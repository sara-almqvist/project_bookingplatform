export function isText(value) {
  return typeof value === 'string' && value.trim() !== '';
}

export function isPositiveNumber(value) {
  return typeof value === 'number' && !Number.isNaN(value) && value > 0;
}

export function validateTextFields(...fields) {
  return (req, res, next) => {
    const invalidField = fields.find((field) => !isText(req.body?.[field]));

    if (invalidField) {
      return res
        .status(400)
        .json({ error: `${invalidField} saknas eller måste vara text` });
    }

    next();
  };
}

export function validateNumberFields(...fields) {
  return (req, res, next) => {
    const invalidField = fields.find(
      (field) => !isPositiveNumber(req.body?.[field])
    );

    if (invalidField) {
      return res.status(400).json({
        error: `${invalidField} saknas eller måste vara ett giltigt nummer`,
      });
    }

    next();
  };
}
