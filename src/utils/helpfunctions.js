export function isText(value) {
  return typeof value === 'string' && value.trim() !== '';
}

export function isPositiveNumber(value) {
  return typeof value === 'number' && !Number.isNaN(value) && value > 0;
}

export function isValidDate(value) {
  if (typeof value !== 'string') return false;

  // Regex som säkerställer ISO 8601-format med tid och tidszon (t.ex. Z eller +01:00)
  const isoRegex =
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?(Z|[+-]\d{2}:\d{2})$/;
  if (!isoRegex.test(value)) return false;

  // Kontrollerar att datumet faktiskt existerar (t.ex. inte 30 februari)
  const parsedDate = Date.parse(value); //blir siffra om giltigt datum annars NaN
  return !Number.isNaN(parsedDate);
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

export function validateDateFields(...fields) {
  return (req, res, next) => {
    const invalidField = fields.find(
      (field) => !isValidDate(req.body?.[field])
    );

    if (invalidField) {
      return res.status(400).json({
        error: `${invalidField} saknas eller måste vara ett giltigt datum i ISO-format`,
      });
    }

    next();
  };
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
