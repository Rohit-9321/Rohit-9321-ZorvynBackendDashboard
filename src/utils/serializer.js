const toId = (value) => {
  if (!value) {
    return value;
  }

  if (typeof value === 'string') {
    return value;
  }

  if (value._id) {
    return value._id.toString();
  }

  if (typeof value.toString === 'function') {
    return value.toString();
  }

  return value;
};

const formatUser = (user) => ({
  id: toId(user._id),
  name: user.name,
  email: user.email,
  role: user.role,
  status: user.status,
  lastLogin: user.lastLogin,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

const formatUserStatus = (user) => ({
  id: toId(user._id),
  status: user.status,
  updatedAt: user.updatedAt,
});

const formatUserReference = (userRef) => {
  if (!userRef || typeof userRef !== 'object') {
    return toId(userRef);
  }

  return {
    id: toId(userRef._id),
    name: userRef.name,
    email: userRef.email,
  };
};

const formatTransaction = (transaction) => ({
  id: toId(transaction._id),
  userId: formatUserReference(transaction.userId),
  amount: transaction.amount,
  type: transaction.type,
  category: transaction.category,
  date: transaction.date,
  notes: transaction.notes,
  createdAt: transaction.createdAt,
  updatedAt: transaction.updatedAt,
  isDeleted: transaction.isDeleted,
});

module.exports = {
  toId,
  formatUser,
  formatUserStatus,
  formatUserReference,
  formatTransaction,
};