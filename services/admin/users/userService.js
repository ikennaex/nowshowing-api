const userModel = require("../../../models/user");

const getUsers = async (page, limit) => {
    return await userModel.aggregate([
        {
            $lookup: {
                from: "wallets",
                localField: "_id",
                foreignField: "user",
                as: "wallet"
            }
        },
        {
            $unwind: {
                path: "$wallet",
                preserveNullAndEmptyArrays: true
            }
        },
        {
            $project: {
                firstName: 1,
                lastName: 1,
                email: 1,
                phoneNumber: 1,
                status: 1,
                createdAt: 1,
                walletBalance: {
                    $ifNull: ["$wallet.balance", 0]
                },
                walletFrozen: {
                    $ifNull: ["$wallet.isFrozen", false]
                }
            }
        },
        {
            $sort: {
                createdAt: -1
            }
        },
        {
            $skip: (page - 1) * limit
        },
        {
            $limit: limit
        }
    ]);
};

const getUserById = async (id) => {
  return await userModel.findById(id);
}

const searchUsers = async (keyword) => {
  return await userModel.find({
    $or: [
      { firstName: { $regex: keyword, $options: "i" } },
      { lastName: { $regex: keyword, $options: "i" } },

      { email: { $regex: keyword, $options: "i" } },

      { phoneNumber: { $regex: keyword, $options: "i" } },
    ],
  });
};

// Only these fields are ever writable through the admin "edit user" action.
// Previously the raw request body was passed straight to findByIdAndUpdate,
// which meant a request could also overwrite hashPass, transactionPin, otp,
// refreshToken, or isDeleted directly, bypassing hashing/login entirely.
const EDITABLE_USER_FIELDS = [
  "firstName",
  "lastName",
  "email",
  "phoneNumber",
  "status",
  "notificationsEnabled",
];

const updateUser = async (id, data) => {
  const updates = {};
  for (const field of EDITABLE_USER_FIELDS) {
    if (data[field] !== undefined) updates[field] = data[field];
  }

  return await userModel.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  });
};

const suspendUser = async (id) => {
  return await userModel.findByIdAndUpdate(
    id,

    {
      status: "suspended",
    },

    {
      new: true,
    },
  );
};

const activateUser = async (id) => {
  return await userModel.findByIdAndUpdate(
    id,

    {
      status: "active",
    },

    {
      new: true,
    },
  );
};

const verifyUser = async (id) => {
  return await userModel.findByIdAndUpdate(
    id,

    {
      verified: true,
    },

    {
      new: true,
    },
  );
};

module.exports = {
  getUsers,

  getUserById,

  searchUsers,

  updateUser,

  suspendUser,

  activateUser,

  verifyUser,
};
