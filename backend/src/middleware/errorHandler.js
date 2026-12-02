const errorHandler = (error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    if (error.code === 11000) {
        return res.status(409).json({
            status: "error",
            code: "CONFLICT",
            message: "A record with that information already exists.",
        });
    }

    if (error.name === "ValidationError" || error.name === "CastError") {
        return res.status(400).json({
            status: "error",
            code: "VALIDATION_ERROR",
            message: "Please check the submitted information.",
        });
    }

    console.error("API request failed:", error.message);
    return res.status(500).json({
        status: "error",
        code: "INTERNAL_ERROR",
        message: "Something went wrong. Please try again.",
    });
};

export default errorHandler;
