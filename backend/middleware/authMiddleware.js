
const jwt = require("jsonwebtoken");
const db = require("../config/db");

// Verify the user's authentication token
exports.authenticateToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Authentication required. Please log in.",
    });
  }

  const token = authHeader.split(" ")[1];

  if (!process.env.JWT_SECRET) {
    return res.status(500).json({
      message: "Authentication configuration is missing.",
    });
  }

  let decoded;

  try {
    decoded = jwt.verify(
      token,
      process.env.JWT_SECRET,
      { algorithms: ["HS256"] }
    );

  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired authentication token.",
    });
  }

  try {
    // Get the latest user information from MySQL
    const [users] = await db.execute(
      `SELECT
        id,
        full_name,
        email,
        role,
        is_active
       FROM users
       WHERE id = ?`,
      [decoded.sub]
    );

    if (users.length === 0 || !users[0].is_active) {
      return res.status(401).json({
        message: "Account not found or inactive.",
      });
    }

    // Attach authenticated user to the request
    req.user = {
      id: users[0].id,
      full_name: users[0].full_name,
      email: users[0].email,
      role: users[0].role,
    };

    next();

  } catch (error) {
    console.error("Authentication error:", error.message);

    res.status(500).json({
      message: "Unable to verify user authentication.",
    });
  }
};


// Check if the authenticated user has the required role
exports.authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        message: "Authentication required.",
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: "You do not have permission to access this resource.",
      });
    }

    next();
  };
};
