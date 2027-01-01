export function getPasswordRequirements(password, repeatPassword = "") {
    const value = typeof password === "string" ? password : "";
    return {
        uppercase: /[A-Z]/.test(value),
        lowercase: /[a-z]/.test(value),
        number: /[0-9]/.test(value),
        special: /[^A-Za-z0-9]/.test(value),
        minLength: value.length >= 8,
        matching: value === repeatPassword && value.length > 0
    };
}

export function meetsPasswordRequirements(password) {
    const { matching, ...requirements } = getPasswordRequirements(password);
    return Object.values(requirements).every(Boolean);
}
