const User = require("../Models/User");

const escapeRegex = (
  value,
) =>
  value.replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&",
  );

const search = async (
  req,
  res,
  next,
) => {
  try {
    const query =
      req.query.q;

    const users =
      await User.find({
        _id: {
          $ne:
            req.auth.userId,
        },

        username: {
          $regex:
            escapeRegex(
              query,
            ),

          $options: "i",
        },
      })
        .select(
          "username avatar status",
        )
        .limit(20)
        .lean();

    return res
      .status(200)
      .json(users);
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  search,
};
