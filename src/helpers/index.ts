import { randomInt } from "crypto";

export function generatePassword(length: number = 8) : string {
    const charset = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+";
    let password = "";
    for (let i = 0; i < length; i++) {
        let randomIndex = Math.floor(Math.random() * charset.length);
        password += charset[randomIndex];
    }
    return password;
}

export function generatePin($digits = 4) {
    return Array.from({ length: $digits }, () => randomInt(0, 10)).join("");
}