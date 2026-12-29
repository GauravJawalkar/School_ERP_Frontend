export function formatRoleName(roleName: string): string {
    return roleName.replace(/_/g, " ");
}

export function formatRoleLabel(roleName: string): string {
    return roleName
        .toLowerCase()
        .replace(/_/g, " ")
        .replace(/\b\w/g, (char) => char.toUpperCase());
}
