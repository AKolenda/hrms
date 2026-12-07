import { ref } from "vue"

// The badge code just scanned. Kept in memory, not the URL, so it doesn't land in browser history.
export const pendingBadge = ref("")
