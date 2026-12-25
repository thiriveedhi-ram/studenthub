const mongoose = require('mongoose');
const { Student, ALLOWED_BRANCHES } = require('../models/Student');

const DEFAULT_PAGE_LIMIT = 10;
const MAX_PAGE_LIMIT = 50;

// Whitelisted sort keys to prevent arbitrary field sorting
const SORT_OPTIONS = {
  recent: { createdAt: -1, _id: -1 },
  name: { name: 1, _id: 1 },
  name_desc: { name: -1, _id: -1 },
  rollNo: { rollNo: 1, _id: 1 },
  cgpa: { cgpa: -1, name: 1 },
  cgpa_asc: { cgpa: 1, name: 1 },
};

/**
 * Escape special regex characters in user search input to prevent regex errors or ReDoS.
 */
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Create a lightweight Error with an HTTP status code.
 */
function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

/**
 * Validate MongoDB ObjectId before hitting the database.
 */
function assertValidObjectId(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw createHttpError(400, 'Invalid student ID format.');
  }
}

/**
 * Sanitize and validate incoming student payload for create and update operations.
 */
function buildStudentPayload(body) {
  if (!body || typeof body !== 'object') {
    throw createHttpError(400, 'Request body is required.');
  }

  const rawYear = body.year;
  const rawCgpa = body.cgpa;

  if (rawYear === '' || rawYear === null || rawYear === undefined) {
    throw createHttpError(400, 'Academic year is required.');
  }

  if (rawCgpa === '' || rawCgpa === null || rawCgpa === undefined) {
    throw createHttpError(400, 'CGPA is required.');
  }

  const parsedYear = Number(rawYear);
  const parsedCgpa = Number(rawCgpa);

  if (Number.isNaN(parsedYear)) {
    throw createHttpError(400, 'Academic year must be a valid number.');
  }

  if (Number.isNaN(parsedCgpa)) {
    throw createHttpError(400, 'CGPA must be a valid number.');
  }

  return {
    name: typeof body.name === 'string' ? body.name.trim() : '',
    rollNo:
      typeof body.rollNo === 'string' ? body.rollNo.trim().toUpperCase() : '',
    email:
      typeof body.email === 'string' ? body.email.trim().toLowerCase() : '',
    phone: typeof body.phone === 'string' ? body.phone.trim() : '',
    branch: typeof body.branch === 'string' ? body.branch.trim() : '',
    year: parsedYear,
    cgpa: Math.round(parsedCgpa * 100) / 100,
  };
}

/**
 * POST /api/students
 */
async function createStudent(req, res, next) {
  try {
    const payload = buildStudentPayload(req.body);
    const student = await Student.create(payload);

    return res.status(201).json({
      success: true,
      message: 'Student created successfully.',
      data: student,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/students
 * Supports search, branch, year, sort, page, and limit query parameters.
 */
async function getStudents(req, res, next) {
  try {
    const {
      search = '',
      branch = '',
      year = '',
      sort = 'recent',
      page = '1',
      limit = String(DEFAULT_PAGE_LIMIT),
    } = req.query;

    const filter = {};

    const trimmedSearch = String(search).trim();
    if (trimmedSearch) {
      const safeRegex = new RegExp(escapeRegex(trimmedSearch), 'i');
      filter.$or = [
        { name: safeRegex },
        { rollNo: safeRegex },
        { email: safeRegex },
      ];
    }

    const trimmedBranch = String(branch).trim();
    if (trimmedBranch) {
      if (!ALLOWED_BRANCHES.includes(trimmedBranch)) {
        throw createHttpError(400, 'Invalid department filter.');
      }
      filter.branch = trimmedBranch;
    }

    const trimmedYear = String(year).trim();
    if (trimmedYear) {
      const parsedYear = Number(trimmedYear);
      if (!Number.isInteger(parsedYear) || parsedYear < 1 || parsedYear > 4) {
        throw createHttpError(400, 'Academic year filter must be between 1 and 4.');
      }
      filter.year = parsedYear;
    }

    const parsedPage = Math.max(1, parseInt(page, 10) || 1);
    const parsedLimit = Math.min(
      MAX_PAGE_LIMIT,
      Math.max(1, parseInt(limit, 10) || DEFAULT_PAGE_LIMIT)
    );
    const skip = (parsedPage - 1) * parsedLimit;
    const sortQuery = SORT_OPTIONS[sort] || SORT_OPTIONS.recent;

    const [students, totalRecords] = await Promise.all([
      Student.find(filter)
        .sort(sortQuery)
        .skip(skip)
        .limit(parsedLimit)
        .lean(),
      Student.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(totalRecords / parsedLimit);

    return res.status(200).json({
      success: true,
      data: students,
      pagination: {
        totalRecords,
        totalPages,
        currentPage: parsedPage,
        limit: parsedLimit,
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/students/:id
 */
async function getStudentById(req, res, next) {
  try {
    assertValidObjectId(req.params.id);

    const student = await Student.findById(req.params.id).lean();
    if (!student) {
      throw createHttpError(404, 'Student not found.');
    }

    return res.status(200).json({
      success: true,
      data: student,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PUT /api/students/:id
 */
async function updateStudent(req, res, next) {
  try {
    assertValidObjectId(req.params.id);
    const payload = buildStudentPayload(req.body);

    const updatedStudent = await Student.findByIdAndUpdate(
      req.params.id,
      payload,
      {
        returnDocument: 'after',
        runValidators: true,
      }
    );

    if (!updatedStudent) {
      throw createHttpError(404, 'Student not found.');
    }

    return res.status(200).json({
      success: true,
      message: 'Student updated successfully.',
      data: updatedStudent,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/students/:id
 */
async function deleteStudent(req, res, next) {
  try {
    assertValidObjectId(req.params.id);

    const deletedStudent = await Student.findByIdAndDelete(req.params.id).lean();
    if (!deletedStudent) {
      throw createHttpError(404, 'Student not found.');
    }

    return res.status(200).json({
      success: true,
      message: 'Student deleted successfully.',
      data: deletedStudent,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/stats
 * Computes dashboard summary values dynamically from MongoDB records.
 */
async function getStats(_req, res, next) {
  try {
    const [totalStudents, departments, years] = await Promise.all([
      Student.countDocuments(),
      Student.distinct('branch'),
      Student.distinct('year'),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        totalStudents,
        totalDepartments: departments.length,
        academicYears: years.length,
        departments: departments.sort(),
        years: years.sort((a, b) => a - b),
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/health
 */
function getHealth(_req, res) {
  const isConnected = mongoose.connection.readyState === 1;

  return res.status(200).json({
    success: true,
    status: 'ok',
    database: isConnected ? 'connected' : 'disconnected',
    readOnlyDemo: process.env.READ_ONLY_DEMO === 'true',
    timestamp: new Date().toISOString(),
  });
}

module.exports = {
  createStudent,
  getStudents,
  getStudentById,
  updateStudent,
  deleteStudent,
  getStats,
  getHealth,
};
