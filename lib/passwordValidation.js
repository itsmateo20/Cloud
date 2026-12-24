export function getPasswordRequirements(password, repeatPassword = "") {
    return {
        uppercase: /[A-Z]/.test(password),
        lowercase: /[a-z]/.test(password),
        number: /[0-9]/.test(password),
        special: /[^A-Za-z0-9]/.test(password),
        minLength: password.length >= 8,
        matching: password === repeatPassword && password.length > 0
    };
}

export function meetsPasswordRequirements(password) {
    const { matching, ...requirements } = getPasswordRequirements(password);
    return Object.values(requirements).every(Boolean);
}
