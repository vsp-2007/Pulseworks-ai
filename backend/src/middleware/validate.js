const validate = (schema, source = "body") => (req, res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
        return res.status(400).json({
            status: "error",
            code: "VALIDATION_ERROR",
            message: "Please check the submitted information.",
            details: result.error.issues.map(({ path, message }) => ({
                field: path.join("."),
                message,
            })),
        });
    }

    if (source === "query") {
        req.validatedQuery = result.data;
    } else {
        req[source] = result.data;
    }
    return next();
};

export default validate;
