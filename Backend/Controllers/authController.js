const User = require("../Models/User");

const { hashPassword, verifyPassword } = require("../Utils/password");

const {
  createAuthToken,
  setAuthCookie,
  clearAuthCookie,
  getTabIdFromRequest,
} = require("../Utils/authToken");

const { sendError } = require("../Utils/errors");

const generateAvatarDetails = (username) => {
  const initials = username
    .split(" ")
    .map((word) => word[0].toUpperCase())
    .join("")
    .slice(0, 2);

  const colors = ["#4CAF50", "#FFC107", "#03A9F4", "#E91E63", "#9C27B0"];

  const colorIndex =
    username
      .split("")
      .reduce((sum, character) => sum + character.charCodeAt(0), 0) %
    colors.length;

  return {
    initials,
    color: colors[colorIndex],
  };
};

const register = async (req, res, next) => {
  try {
    const { username, email, password } = req.body;

    const userExists = await User.findOne({
      $or: [{ email }, { username }],
    }).select("_id");

    if (userExists) {
      return sendError(
        res,
        409,
        "ACCOUNT_EXISTS",
        "An account with that username or email already exists",
      );
    }

    const passwordHash = await hashPassword(password);

    const avatar = generateAvatarDetails(username);

    const user = await User.create({
      username,
      email,
      password: passwordHash,
      avatar,
      status: "offline",
    });

    return res.status(201).json({
      success: true,

      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
        status: user.status,
      },
    });
  } catch (error) {
    return next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const tabId = getTabIdFromRequest(req);

    if (tabId === undefined) {
      return sendError(
        res,
        400,
        "INVALID_TAB_SESSION",
        "Invalid browser tab session",
      );
    }

    const user = await User.findOne({
      email,
    });

    if (!user) {
      return sendError(
        res,
        401,
        "INVALID_CREDENTIALS",
        "Invalid email or password",
      );
    }

    const passwordMatches = await verifyPassword(password, user.password);

    if (!passwordMatches) {
      return sendError(
        res,
        401,
        "INVALID_CREDENTIALS",
        "Invalid email or password",
      );
    }

    const token = createAuthToken(user._id);

    setAuthCookie(res, token, tabId);

    if (user.status !== "online") {
      user.status = "online";

      await user.save();
    }

    return res.status(200).json({
      success: true,

      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
        status: user.status,
      },
    });
  } catch (error) {
    return next(error);
  }
};

const logout = async (req, res, next) => {
  try {
    const user = await User.findById(req.auth.userId);

    if (user) {
      user.status = "offline";

      await user.save();
    }

    clearAuthCookie(res, req.auth.tabId);

    return res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    clearAuthCookie(res);

    return next(error);
  }
};

const me = async (req, res, next) => {
  try {
    const user = await User.findById(req.auth.userId).select("-password");

    if (!user) {
      clearAuthCookie(res, req.auth.tabId);

      return sendError(
        res,
        401,
        "INVALID_SESSION",
        "Authentication session is no longer valid",
      );
    }

    return res.status(200).json({
      success: true,

      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
        status: user.status,
      },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  register,
  login,
  logout,
  me,
};
