const mongoose = require('mongoose');

const ALLOWED_BRANCHES = ['CSE', 'ECE', 'EEE', 'IT', 'Mechanical', 'Civil'];

const studentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required.'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters long.'],
      maxlength: [100, 'Name cannot exceed 100 characters.'],
    },
    rollNo: {
      type: String,
      required: [true, 'Roll number is required.'],
      unique: true,
      uppercase: true,
      trim: true,
      minlength: [2, 'Roll number must be at least 2 characters long.'],
      maxlength: [30, 'Roll number cannot exceed 30 characters.'],
      match: [
        /^[A-Z0-9_-]+$/,
        'Roll number may contain only letters, numbers, hyphens, and underscores.',
      ],
    },
    email: {
      type: String,
      required: [true, 'Email address is required.'],
      trim: true,
      lowercase: true,
      maxlength: [120, 'Email address cannot exceed 120 characters.'],
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        'Please provide a valid email address.',
      ],
    },
    phone: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: function (value) {
          if (!value) return true;
          return /^[+\d\s()-]{7,20}$/.test(value);
        },
        message: 'Please provide a valid phone number (7 to 20 characters).',
      },
    },
    branch: {
      type: String,
      required: [true, 'Department is required.'],
      enum: {
        values: ALLOWED_BRANCHES,
        message: `Department must be one of: ${ALLOWED_BRANCHES.join(', ')}.`,
      },
    },
    year: {
      type: Number,
      required: [true, 'Academic year is required.'],
      min: [1, 'Academic year must be between 1 and 4.'],
      max: [4, 'Academic year must be between 1 and 4.'],
      validate: {
        validator: Number.isInteger,
        message: 'Academic year must be a whole number between 1 and 4.',
      },
    },
    cgpa: {
      type: Number,
      required: [true, 'CGPA is required.'],
      min: [0, 'CGPA must be between 0 and 10.'],
      max: [10, 'CGPA must be between 0 and 10.'],
    },
  },
  {
    timestamps: true,
  }
);

const Student = mongoose.model('Student', studentSchema);

module.exports = {
  Student,
  ALLOWED_BRANCHES,
};
