// The cover photo of a collection is a site photo (see SiteImage): this slot.
// Without a photo chosen in that slot, Collection.thumbnailUrl is shown.
export const collectionPhotoSlot = (collectionId: string) => `collection.${collectionId}`
