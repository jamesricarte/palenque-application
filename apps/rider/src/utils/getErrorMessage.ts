function asRecord(value: unknown): Record<string, unknown> {
    return value !== null && typeof value === "object"
        ? (value as Record<string, unknown>)
        : {};
}

export function getErrorMessage(error: unknown, fallback = "Unknown error"): string {
    const details = asRecord(error);
    const responseData = asRecord(details.response).data;
    const payload = asRecord(responseData);
    const candidates = [
        payload.error,
        asRecord(payload.error).message,
        payload.message,
        responseData,
        details.message,
        error,
    ];

    return (
        candidates.find(
            (candidate): candidate is string =>
                typeof candidate === "string" && candidate.trim().length > 0,
        ) ?? fallback
    );
}
