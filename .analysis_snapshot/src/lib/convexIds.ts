export function toConvexId<T>(
  id: string,
  docs: Array<{ _id: T }>,
  entityName: string = "document",
) {
  if (!id || typeof id !== "string") {
    throw new Error(`Invalid ${entityName} id: ${id}`)
  }
  const match = docs.find((d) => String(d._id) === String(id))
  if (!match) {
    throw new Error(`${entityName} not found`)
  }
  return match._id as T
}
