import Events from "node:events";
const event = new Events()
event.setMaxListeners(0)
export default event
export const RunIndexSync = "RunIndexSync"
export const RunMediaProcessing = "RunMediaProcessing"
export const StopMediaProcessing = "StopMediaProcessing"
export const RunGetMediaList = "RunGetMediaList"
export const NewMediaFound = "NewMediaFound"

