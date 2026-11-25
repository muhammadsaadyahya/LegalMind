import mongoose from "mongoose";
import Case from "../models/Case.js";
import Document from "../models/Document.js";

// Works for raw ObjectIds and populated User docs
const toIdString = (value) => {
  if (!value) return null;
  return (value._id ?? value).toString();
};

// Admin, the case's client, or the case's lawyer
export const canAccessCase = (user, caseDoc) => {
  if (!user || !user.id || !caseDoc) return false;
  if (user.role === "admin") return true;

  const userId = user.id.toString();
  return (
    toIdString(caseDoc.clientId) === userId ||
    toIdString(caseDoc.lawyerId) === userId
  );
};

// Returns the case if the user may access it, otherwise null (treat as 404)
export const getAccessibleCase = async (user, caseId) => {
  if (!mongoose.isValidObjectId(caseId)) return null;
  const caseDoc = await Case.findById(caseId);
  return canAccessCase(user, caseDoc) ? caseDoc : null;
};

// Returns the document if the user may access its case, otherwise null (treat as 404)
export const getAccessibleDocument = async (user, docId) => {
  if (!mongoose.isValidObjectId(docId)) return null;
  const doc = await Document.findById(docId);
  if (!doc) return null;
  const caseDoc = await getAccessibleCase(user, doc.caseId);
  return caseDoc ? doc : null;
};
