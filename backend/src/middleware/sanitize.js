const sanitizeValue = (value) => {
    if (Array.isArray(value)) {
        return value.map(sanitizeValue);
    }
    if (value && typeof value === "object") {
        return Object.fromEntries(
            Object.entries(value)
                .filter(([key]) => !key.startsWith("$") && !key.includes("."))
                .map(([key, child]) => [key, sanitizeValue(child)])
        );
    }
    return value;
};

const sanitize = (req, res, next) => {
    if (req.body && typeof req.body === "object") {
        req.body = sanitizeValue(req.body);
    }
    return next();
};

export default sanitize;
