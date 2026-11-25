import {
  getAllUsersService,
  getUserByIdService,
  updateUserService,
  deleteUserService,
  getUserByRoleService,
} from "../service/userService.js";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { dirname } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Fields a user may change on their own profile via PUT /:id.
// role, password, isVerified, lastLogin, notifications are never editable here.
const PROFILE_FIELDS = ["fullName", "email", "phone", "gender", "bio", "location"];
// Admins may additionally change these on any user
const ADMIN_ONLY_FIELDS = ["role", "isVerified"];

// What other users may see about someone (no email, login times, notifications)
const PUBLIC_FIELDS = ["_id", "fullName", "role", "avatar", "bio"];

const pickFields = (source, fields) => {
  const data = {};
  for (const field of fields) {
    if (source?.[field] !== undefined) data[field] = source[field];
  }
  return data;
};

export const getAllUsers = async (req, res) => {
  try {
    const users = await getAllUsersService();
    res.json(users);
  } catch (error) {
    res.status(500).json({ msg: error.message });
  }
};

export const getUserById = async (req, res) => {
  try {
    const user = await getUserByIdService(req.params.id);
    if (!user) return res.status(404).json({ msg: "User not found" });

    // Full profile only for the user themself or an admin
    const isAdmin = req.user.role === "admin";
    const isOwner = req.user.id === req.params.id;
    if (isAdmin || isOwner) return res.json(user);

    res.json(pickFields(user.toObject(), PUBLIC_FIELDS));
  } catch (error) {
    res.status(500).json({ msg: error.message });
  }
};

export const updateUser = async (req, res) => {
  const isAdmin = req.user.role === "admin";
  const isOwner = req.user.id === req.params.id;

  if (!isAdmin && !isOwner) {
    return res.status(403).json({ msg: "Access denied" });
  }
  try {
    const allowed = isAdmin
      ? [...PROFILE_FIELDS, ...ADMIN_ONLY_FIELDS]
      : PROFILE_FIELDS;
    const data = pickFields(req.body, allowed);
    if (data.role !== undefined && !["client", "lawyer", "admin"].includes(data.role)) {
      return res.status(400).json({ msg: "Invalid role." });
    }
    const user = await updateUserService(req.params.id, data);
    res.json(user);
  } catch (error) {
    res.status(500).json({ msg: error.message });
  }
};

export const deleteUser = async (req, res) => {
  const isAdmin = req.user.role === "admin";
  const isOwner = req.user.id === req.params.id;

  if (!isAdmin && !isOwner) {
    return res.status(403).json({ msg: "Access denied" });
  }

  try {
    const deletedUser = await deleteUserService(req.params.id);
    if (!deletedUser) {
      return res.status(404).json({ msg: "User not found" });
    }
    const userObj = deletedUser.toObject();
    delete userObj.password;
    res.status(200).json({ msg: "User deleted successfully", user: userObj });
  } catch (error) {
    res.status(500).json({ msg: "Server error", error: error.message });
  }
};
export const getAllLawyers = async (req, res) => {
  const lawyers = await getUserByRoleService("lawyer");
  res.json(lawyers);
};
export const uploadAvatar = async (req, res) => {
  const isAdmin = req.user.role === "admin";
  const isOwner = req.user.id === req.params.id;

  if (!isAdmin && !isOwner) {
    return res.status(403).json({ msg: "Access denied" });
  }
  try {
    const user = await updateUserService(
      req.params.id,
      { avatar: req.file.filename },
      { new: true }
    );

    if (!user) return res.status(404).json({ msg: "User not found" });

    res.json(user);
  } catch (error) {
    res.status(500).json({ msg: error.message });
  }
};

export const getAvatar = async (req, res) => {
  try {
    const user = await getUserByIdService(req.params.id);

    if (!user) {
      return res.status(404).json({ msg: "User not found" });
    }

    if (!user.avatar || user.avatar === "default-avatar-url.jpg") {
      return res.status(404).json({ msg: "Avatar not found" });
    }

    const avatarPath = path.join(
      __dirname,
      "../uploads/profile-pics",
      user.avatar
    );

    // Check if file exists
    if (!fs.existsSync(avatarPath)) {
      return res.status(404).json({ msg: "Avatar file not found" });
    }

    res.sendFile(avatarPath);
  } catch (error) {
    res.status(500).json({ msg: error.message });
  }
};
