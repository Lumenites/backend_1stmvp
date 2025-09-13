// middleware/role.js
function requireUserRole(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Not authenticated' });
  if (req.user.role !== 'User') return res.status(403).json({ error: 'Only Users can access this endpoint' });
  next();
}

function requireAdminRole(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Not authenticated' });
  if (req.user.role !== 'Admin') return res.status(403).json({ error: 'Only Admins can access this endpoint' });
  next();
}

module.exports = { requireUserRole, requireAdminRole };
