require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { Student } = require('../models/Student');

// 20 fictional sample student records using example.com email addresses
const sampleStudents = [
  {
    name: 'Aarav Sharma',
    rollNo: '21CSE001',
    email: 'aarav.sharma@example.com',
    phone: '+91 9876543210',
    branch: 'CSE',
    year: 4,
    cgpa: 8.92,
  },
  {
    name: 'Priya Nair',
    rollNo: '21CSE014',
    email: 'priya.nair@example.com',
    phone: '+91 9876543211',
    branch: 'CSE',
    year: 4,
    cgpa: 9.35,
  },
  {
    name: 'Rohan Verma',
    rollNo: '22ECE008',
    email: 'rohan.verma@example.com',
    phone: '+91 9876543212',
    branch: 'ECE',
    year: 3,
    cgpa: 8.15,
  },
  {
    name: 'Sneha Reddy',
    rollNo: '22IT019',
    email: 'sneha.reddy@example.com',
    phone: '+91 9876543213',
    branch: 'IT',
    year: 3,
    cgpa: 9.1,
  },
  {
    name: 'Karthik Patel',
    rollNo: '23MECH005',
    email: 'karthik.patel@example.com',
    phone: '+91 9876543214',
    branch: 'Mechanical',
    year: 2,
    cgpa: 7.64,
  },
  {
    name: 'Ananya Iyer',
    rollNo: '23EEE012',
    email: 'ananya.iyer@example.com',
    phone: '+91 9876543215',
    branch: 'EEE',
    year: 2,
    cgpa: 8.48,
  },
  {
    name: 'Vikram Singh',
    rollNo: '24CIV003',
    email: 'vikram.singh@example.com',
    phone: '+91 9876543216',
    branch: 'Civil',
    year: 1,
    cgpa: 7.85,
  },
  {
    name: 'Meera Krishnan',
    rollNo: '21IT027',
    email: 'meera.krishnan@example.com',
    phone: '+91 9876543217',
    branch: 'IT',
    year: 4,
    cgpa: 9.44,
  },
  {
    name: 'Siddharth Joshi',
    rollNo: '22CSE031',
    email: 'siddharth.joshi@example.com',
    phone: '+91 9876543218',
    branch: 'CSE',
    year: 3,
    cgpa: 8.27,
  },
  {
    name: 'Divya Menon',
    rollNo: '23ECE022',
    email: 'divya.menon@example.com',
    phone: '',
    branch: 'ECE',
    year: 2,
    cgpa: 8.71,
  },
  {
    name: 'Arjun Deshmukh',
    rollNo: '21MECH011',
    email: 'arjun.deshmukh@example.com',
    phone: '+91 9876543220',
    branch: 'Mechanical',
    year: 4,
    cgpa: 7.42,
  },
  {
    name: 'Kavya Rao',
    rollNo: '24CSE009',
    email: 'kavya.rao@example.com',
    phone: '+91 9876543221',
    branch: 'CSE',
    year: 1,
    cgpa: 9.05,
  },
  {
    name: 'Nikhil Gupta',
    rollNo: '22EEE016',
    email: 'nikhil.gupta@example.com',
    phone: '+91 9876543222',
    branch: 'EEE',
    year: 3,
    cgpa: 7.93,
  },
  {
    name: 'Pooja Kulkarni',
    rollNo: '23CIV018',
    email: 'pooja.kulkarni@example.com',
    phone: '',
    branch: 'Civil',
    year: 2,
    cgpa: 8.34,
  },
  {
    name: 'Rahul Chatterjee',
    rollNo: '24IT004',
    email: 'rahul.chatterjee@example.com',
    phone: '+91 9876543224',
    branch: 'IT',
    year: 1,
    cgpa: 8.6,
  },
  {
    name: 'Neha Bansal',
    rollNo: '21ECE029',
    email: 'neha.bansal@example.com',
    phone: '+91 9876543225',
    branch: 'ECE',
    year: 4,
    cgpa: 8.88,
  },
  {
    name: 'Varun Malhotra',
    rollNo: '22CIV007',
    email: 'varun.malhotra@example.com',
    phone: '+91 9876543226',
    branch: 'Civil',
    year: 3,
    cgpa: 7.28,
  },
  {
    name: 'Ishita Sen',
    rollNo: '24EEE010',
    email: 'ishita.sen@example.com',
    phone: '+91 9876543227',
    branch: 'EEE',
    year: 1,
    cgpa: 8.52,
  },
  {
    name: 'Aditya Kulkarni',
    rollNo: '23CSE042',
    email: 'aditya.kulkarni@example.com',
    phone: '+91 9876543228',
    branch: 'CSE',
    year: 2,
    cgpa: 9.18,
  },
  {
    name: 'Tanvi Kapoor',
    rollNo: '24MECH015',
    email: 'tanvi.kapoor@example.com',
    phone: '',
    branch: 'Mechanical',
    year: 1,
    cgpa: 8.09,
  },
];

async function seedStudents() {
  try {
    await connectDB();

    const rollNumbers = sampleStudents.map((s) => s.rollNo);
    const existing = await Student.find({ rollNo: { $in: rollNumbers } })
      .select('rollNo')
      .lean();

    const existingRollNos = new Set(existing.map((doc) => doc.rollNo));
    const missingStudents = sampleStudents.filter(
      (student) => !existingRollNos.has(student.rollNo)
    );

    if (missingStudents.length === 0) {
      console.log('All 20 sample students already exist. No changes made.');
    } else {
      await Student.insertMany(missingStudents);
      console.log(
        `Seeded ${missingStudents.length} new sample student(s). (${existing.length} already existed)`
      );
    }
  } catch (err) {
    console.error('Error seeding database:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
}

seedStudents();
