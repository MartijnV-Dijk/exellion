export function mapDisplayName(areaId: string) {
  return areaId
    .replace(/^Map/, "")
    .replace(/_+$/, "")
    .replace(/_/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2");
}
