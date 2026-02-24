const { GraphQLScalarType, Kind } = require('graphql');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Employee = require('../models/Employee');
const cloudinary = require('cloudinary').v2;

// configure cloudinary from env
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || '',
  api_key: process.env.CLOUDINARY_API_KEY || '',
  api_secret: process.env.CLOUDINARY_API_SECRET || '',
});

// simple date scalar
const dateScalar = new GraphQLScalarType({
  name: 'Date',
  description: 'Custom Date scalar type',
  parseValue(value) {
    return new Date(value); // incoming
  },
  serialize(value) {
    return value instanceof Date ? value.toISOString() : null;
  },
  parseLiteral(ast) {
    if (ast.kind === Kind.STRING) {
      return new Date(ast.value);
    }
    return null;
  },
});

module.exports = {
  Date: dateScalar,
  Query: {
    login: async (_, { usernameOrEmail, password }) => {
      const user = await User.findOne({
        $or: [{ username: usernameOrEmail }, { email: usernameOrEmail }],
      });
      if (!user) {
        throw new Error('User not found');
      }
      const valid = await user.comparePassword(password);
      if (!valid) {
        throw new Error('Invalid password');
      }
      const token = jwt.sign(
        { id: user._id, username: user.username, email: user.email },
        process.env.JWT_SECRET || 'secret',
        { expiresIn: '1h' }
      );
      return { token, user };
    },
    getAllEmployees: async () => {
      return Employee.find();
    },
    getEmployeeById: async (_, { id }) => {
      return Employee.findById(id);
    },
    searchEmployees: async (_, { designation, department }) => {
      const filter = {};
      if (designation) filter.designation = designation;
      if (department) filter.department = department;
      return Employee.find(filter);
    },
  },
  Mutation: {
    signup: async (_, { input }) => {
      const { username, email, password } = input;
      // simple validation
      if (!username || !email || !password) {
        throw new Error('All fields are required');
      }
      const exists = await User.findOne({
        $or: [{ username }, { email }],
      });
      if (exists) {
        throw new Error('Username or email already in use');
      }
      const user = new User({ username, email, password });
      await user.save();
      const token = jwt.sign(
        { id: user._id, username: user.username, email: user.email },
        process.env.JWT_SECRET || 'secret',
        { expiresIn: '1h' }
      );
      return { token, user };
    },
    addEmployee: async (_, { input }, context) => {
      // optionally check authentication
      // upload photo if base64 string provided
      let photoUrl = input.employee_photo;
      if (input.employee_photo && input.employee_photo.startsWith('data:')) {
        // upload to cloudinary
        const result = await cloudinary.uploader.upload(input.employee_photo, {
          folder: 'employees',
        });
        photoUrl = result.secure_url;
      }
      if (input.salary < 1000) {
        throw new Error('Salary must be at least 1000');
      }
      const employee = new Employee({ ...input, employee_photo: photoUrl });
      await employee.save();
      return employee;
    },
    updateEmployee: async (_, { id, input }) => {
      if (input.salary && input.salary < 1000) {
        throw new Error('Salary must be at least 1000');
      }
      // handle photo update
      let photoUrl = input.employee_photo;
      if (input.employee_photo && input.employee_photo.startsWith('data:')) {
        const result = await cloudinary.uploader.upload(input.employee_photo, {
          folder: 'employees',
        });
        photoUrl = result.secure_url;
      }
      const update = { ...input, employee_photo: photoUrl, updated_at: Date.now() };
      const emp = await Employee.findByIdAndUpdate(id, update, { new: true });
      if (!emp) throw new Error('Employee not found');
      return emp;
    },
    deleteEmployee: async (_, { id }) => {
      const res = await Employee.findByIdAndDelete(id);
      return res ? true : false;
    },
  },
};
