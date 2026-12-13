const mongoose = require('mongoose');
const Note = require('../models/Note');
const { appEvents, EVENTS } = require('../events/appEvents');

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

/**
 * Validates note ID, fetches the note, and enforces owner-or-admin access.
 * @param {string} noteId
 * @param {{ id: string, role: string }} user
 */
async function findAuthorizedNote(noteId, user) {
  if (!mongoose.isValidObjectId(noteId)) {
    return { error: { status: 400, message: 'Invalid note ID' } };
  }

  const note = await Note.findById(noteId);
  if (!note) {
    return { error: { status: 404, message: 'Note not found' } };
  }

  const isOwner = note.owner.toString() === user.id;
  const isAdmin = user.role === 'admin';
  if (!isOwner && !isAdmin) {
    return { error: { status: 403, message: 'Forbidden: you do not have access to this note' } };
  }

  return { note };
}

/**
 * Creates a note owned by the authenticated user.
 * POST /api/notes
 */
async function createNote(req, res, next) {
  try {
    const { title, content } = req.body || {};

    if (!isNonEmptyString(title) || !isNonEmptyString(content)) {
      return res.status(400).json({ message: 'Title and content are required' });
    }

    const note = await Note.create({
      title: title.trim(),
      content: content.trim(),
      owner: req.user.id,
    });

    appEvents.emit(EVENTS.NOTE_CREATED, {
      noteId: note._id.toString(),
      title: note.title,
      owner: req.user.id,
    });

    return res.status(201).json(note);
  } catch (err) {
    return next(err);
  }
}

/**
 * Returns all notes belonging to the authenticated user.
 * GET /api/notes
 */
async function getNotes(req, res, next) {
  try {
    const notes = await Note.find({ owner: req.user.id }).sort({ createdAt: 1 });
    return res.status(200).json(notes);
  } catch (err) {
    return next(err);
  }
}

/**
 * Returns all notes across all users (admin only).
 * GET /api/notes/all
 */
async function getAllNotes(req, res, next) {
  try {
    const notes = await Note.find().sort({ createdAt: 1 });
    return res.status(200).json(notes);
  } catch (err) {
    return next(err);
  }
}

/**
 * Returns a single note if owned by the requester or requested by an admin.
 * GET /api/notes/:id
 */
async function getNoteById(req, res, next) {
  try {
    const { note, error } = await findAuthorizedNote(req.params.id, req.user);
    if (error) {
      return res.status(error.status).json({ message: error.message });
    }

    return res.status(200).json(note);
  } catch (err) {
    return next(err);
  }
}

/**
 * Updates a note (PUT requires title and content; PATCH allows partial updates).
 * PUT /api/notes/:id | PATCH /api/notes/:id
 */
async function updateNote(req, res, next) {
  try {
    const { note, error } = await findAuthorizedNote(req.params.id, req.user);
    if (error) {
      return res.status(error.status).json({ message: error.message });
    }

    const { title, content } = req.body || {};
    const isFullUpdate = req.method === 'PUT';

    if (isFullUpdate) {
      if (!isNonEmptyString(title) || !isNonEmptyString(content)) {
        return res.status(400).json({ message: 'Title and content are required for PUT' });
      }
      note.title = title.trim();
      note.content = content.trim();
    } else {
      if (title === undefined && content === undefined) {
        return res.status(400).json({ message: 'Provide title or content to update' });
      }
      if (title !== undefined) {
        if (!isNonEmptyString(title)) {
          return res.status(400).json({ message: 'Title must be a non-empty string' });
        }
        note.title = title.trim();
      }
      if (content !== undefined) {
        if (!isNonEmptyString(content)) {
          return res.status(400).json({ message: 'Content must be a non-empty string' });
        }
        note.content = content.trim();
      }
    }

    await note.save();

    appEvents.emit(EVENTS.NOTE_UPDATED, {
      noteId: note._id.toString(),
      updatedBy: req.user.id,
    });

    return res.status(200).json(note);
  } catch (err) {
    return next(err);
  }
}

/**
 * Deletes a note owned by the requester or by an admin.
 * DELETE /api/notes/:id
 */
async function deleteNote(req, res, next) {
  try {
    const { note, error } = await findAuthorizedNote(req.params.id, req.user);
    if (error) {
      return res.status(error.status).json({ message: error.message });
    }

    await note.deleteOne();

    appEvents.emit(EVENTS.NOTE_DELETED, {
      noteId: note._id.toString(),
      deletedBy: req.user.id,
    });

    return res.status(200).json({ message: 'Note deleted', id: note._id.toString() });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createNote,
  getNotes,
  getAllNotes,
  getNoteById,
  updateNote,
  deleteNote,
};
