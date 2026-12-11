

export function columnasCaja(isTablet: boolean, isLandscape: boolean): number {
    if (isTablet) return 4;
    return isLandscape ? 3 : 2;
}
