const userModel = require("../../models/user");
const bcrypt = require("bcrypt");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const handleRegister = async (req, res) => {
  const { email, phoneNumber, password, firstName, lastName } = req.body;

  if (!email || !password || !firstName || !lastName) {
    return res.status(400).json({ message: "All fields are required" });
  }

  if (!EMAIL_REGEX.test(email)) {
    return res.status(400).json({ message: "Invalid email address" });
  }

  if (password.length < 6) {
    return res
      .status(400)
      .json({ message: "Password must be at least 6 characters" });
  }

  const normalizedEmail = email.toLowerCase().trim();

  try {
    // 1. Check if user already exists (active or deleted)
    const existingUserQuery = [{ email: normalizedEmail }];
    if (phoneNumber) {
      existingUserQuery.push({ phoneNumber });
    }

    const existingUser = await userModel.findOne({
      $or: existingUserQuery,
    });

    // 2. If user exists
    if (existingUser) {
      
      if (!existingUser.isDeleted) {
        if (existingUser.email === normalizedEmail) {
          return res.status(400).json({ message: "Email already exists" });
        }

        if (existingUser.phoneNumber === phoneNumber) {
          return res.status(400).json({ message: "Phone number already exists" });
        }
      }

      // CASE B: User was deleted → RESTORE account
      if (existingUser.isDeleted) {
        const hashedPassword = await bcrypt.hash(password, 10);

        existingUser.isDeleted = false;
        existingUser.deletedAt = null;
        existingUser.firstName = firstName;
        existingUser.lastName = lastName;
        if (phoneNumber) existingUser.phoneNumber = phoneNumber;
        existingUser.hashPass = hashedPassword;

        await existingUser.save();

        return res.status(200).json({
          message: "Account restored successfully",
        });
      }
    }

    // 3. If no user exists → create new one
    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await userModel.create({
      email: normalizedEmail,
      phoneNumber,
      hashPass: hashedPassword,
      firstName,
      lastName,
      isDeleted: false,
    });

    return res.status(201).json({
      message: "Account created successfully",
      user: {
        id: newUser._id,
        email: newUser.email,
        firstName: newUser.firstName,
      },
    });
  } catch (error) {
    console.error("Register error:", error);
    return res.status(500).json({
      message: "Server error",
    });
  }
};

module.exports = {
  handleRegister,
};