
const db = require("../config/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const SALT_ROUNDS = 12;

// Validate email format
function isValidEmail(email) {
  return (
    typeof email === "string" &&
    email.length <= 150 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  );
}

// Validate account information
function validateAccount(full_name, email, password, phone) {
  if (
    typeof full_name !== "string" ||
    full_name.trim().length < 2 ||
    full_name.trim().length > 120
  ) {
    return "Please enter a valid full name.";
  }

  if (!isValidEmail(email)) {
    return "Please enter a valid email address.";
  }

  if (
    typeof password !== "string" ||
    Buffer.byteLength(password, "utf8") < 8 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return "Password must be at least 8 characters and no more than 72 bytes.";
  }

  if (
    phone !== undefined &&
    phone !== null &&
    (typeof phone !== "string" || phone.length > 20)
  ) {
    return "Invalid phone number.";
  }

  return null;
}

// Generate a signed authentication token
function createToken(userId) {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured.");
  }

  return jwt.sign(
    { sub: String(userId) },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "1d",
      algorithm: "HS256",
    }
  );
}


// REGISTER: Customer registration
exports.registerCustomer = async (req, res) => {
  const body = req.body || {};

  const full_name = body.full_name;
  const email = typeof body.email === "string"
    ? body.email.trim().toLowerCase()
    : body.email;
  const password = body.password;
  const phone = body.phone;

  const validationError = validateAccount(
    full_name,
    email,
    password,
    phone
  );

  if (validationError) {
    return res.status(400).json({
      message: validationError,
    });
  }

  let connection;

  try {
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    connection = await db.getConnection();

    await connection.beginTransaction();

    // Public registration always creates a customer
    const [result] = await connection.execute(
      `INSERT INTO users
        (full_name, email, phone, password_hash, role)
       VALUES (?, ?, ?, ?, 'customer')`,
      [
        full_name.trim(),
        email,
        phone?.trim() || null,
        passwordHash,
      ]
    );

    // Automatically create the customer's cart
    await connection.execute(
      "INSERT INTO carts (customer_id) VALUES (?)",
      [result.insertId]
    );

    await connection.commit();

    res.status(201).json({
      message: "Customer account created successfully.",
      user: {
        id: result.insertId,
        full_name: full_name.trim(),
        email,
        role: "customer",
      },
    });

  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "An account with this email already exists.",
      });
    }

    console.error("Registration error:", error.message);

    res.status(500).json({
      message: "Failed to create customer account.",
    });

  } finally {
    if (connection) {
      connection.release();
    }
  }
};


// LOGIN: Owner, staff, and customer login
exports.loginUser = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Please provide your email and password.",
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        message: "Authentication configuration is missing.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const [users] = await db.execute(
      `SELECT
        id,
        full_name,
        email,
        password_hash,
        role,
        is_active
       FROM users
       WHERE email = ?`,
      [normalizedEmail]
    );

    if (users.length === 0 || !users[0].is_active) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    const user = users[0];

    const passwordMatches = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    const token = createToken(user.id);

    res.json({
      message: "Login successful.",
      accessToken: token,
      tokenType: "Bearer",
      expiresIn: process.env.JWT_EXPIRES_IN || "1d",
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
      },
    });

  } catch (error) {
    console.error("Login error:", error.message);

    res.status(500).json({
      message: "Unable to log in.",
    });
  }
};


// GET: Retrieve the currently authenticated user
exports.getCurrentUser = async (req, res) => {
  res.json({
    user: req.user,
  });
};


// CREATE: Owner creates a staff account
exports.createStaff = async (req, res) => {
  const body = req.body || {};

  const full_name = body.full_name;
  const email = typeof body.email === "string"
    ? body.email.trim().toLowerCase()
    : body.email;
  const password = body.password;
  const phone = body.phone;

  const validationError = validateAccount(
    full_name,
    email,
    password,
    phone
  );

  if (validationError) {
    return res.status(400).json({
      message: validationError,
    });
  }

  try {
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    const [result] = await db.execute(
      `INSERT INTO users
        (full_name, email, phone, password_hash, role)
       VALUES (?, ?, ?, ?, 'staff')`,
      [
        full_name.trim(),
        email,
        phone?.trim() || null,
        passwordHash,
      ]
    );

    res.status(201).json({
      message: "Staff account created successfully.",
      user: {
        id: result.insertId,
        full_name: full_name.trim(),
        email,
        role: "staff",
      },
    });

  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "An account with this email already exists.",
      });
    }

    console.error("Create staff error:", error.message);

    res.status(500).json({
      message: "Failed to create staff account.",
    });
  }
};

// GET: Owner views all staff accounts
exports.getStaff = async (req, res) => {
  try {
    const [staff] = await db.execute(
      `SELECT
        id,
        full_name,
        email,
        phone,
        is_active,
        created_at
       FROM users
       WHERE role = 'staff'
       ORDER BY created_at DESC, id DESC`
    );

    res.json({
      message: "Staff accounts retrieved successfully.",
      staff,
    });

  } catch (error) {
    console.error("Get staff error:", error.message);

    res.status(500).json({
      message: "Failed to retrieve staff accounts.",
    });
  }
};


// PATCH: Owner activates or deactivates a staff account
exports.updateStaffStatus = async (req, res) => {
  const { id } = req.params;
  const { is_active } = req.body || {};

  if (!/^\d+$/.test(id) || Number(id) < 1) {
    return res.status(400).json({
      message: "Invalid staff account ID.",
    });
  }

  if (![true, false, 1, 0].includes(is_active)) {
    return res.status(400).json({
      message: "A valid account status is required.",
    });
  }

  try {
    // Make sure the account exists and belongs to the staff role
    const [staff] = await db.execute(
      `SELECT id
       FROM users
       WHERE id = ?
         AND role = 'staff'`,
      [id]
    );

    if (staff.length === 0) {
      return res.status(404).json({
        message: "Staff account not found.",
      });
    }

    const activeValue =
      is_active === true || is_active === 1 ? 1 : 0;

    await db.execute(
      `UPDATE users
       SET is_active = ?
       WHERE id = ?
         AND role = 'staff'`,
      [activeValue, id]
    );

    res.json({
      message: activeValue
        ? "Staff account activated successfully."
        : "Staff account deactivated successfully.",
      staff_id: Number(id),
      is_active: Boolean(activeValue),
    });

  } catch (error) {
    console.error("Update staff status error:", error.message);

    res.status(500).json({
      message: "Failed to update staff account status.",
    });
  }
};
