import { 
  initialize, 
  type ActivationContext,
  Track,
  TakeLane,
  Clip,
  ClipSlot,
  Handle,
  ArrangementSelection,
  ClipSlotSelection,
  DataModelObject,
  ExtensionContext
} from "@ableton-extensions/sdk";

function clearClipNames(clips: Clip<"1.0.0">[])
{
  clips.forEach((clip) => { clip.name = ""; });
}

function clearClipSelectionNames(clips: Clip<"1.0.0">[], start: number, end: number)
{
  if (end < start)
  {
    console.log('clearClipSelectionNames: inconsistent selection range %d -> %d', start, end);
    return;
  }

  clips.forEach((clip) =>
  {
    // Determine if the clip intersects with the selection
    // Note: this requires that start <= end
    if (start <= clip.endTime && end >= clip.startTime)
      clip.name = "";
  });
}

function clearClipSelectionNamesCommand(selection: ArrangementSelection, context: ExtensionContext<"1.0.0">)
{
  const selectedObjects = selection.selected_lanes.map((handle) =>
    context.getObjectFromHandle(handle, DataModelObject));

  if (selectedObjects.length == 0)
    return;

  context.withinTransaction(() =>
  {
    const selectedTracks = selectedObjects.filter(
      (obj): obj is Track<"1.0.0"> => obj instanceof Track);

    if (selectedTracks.length > 0)
    {
      const selectedTrackClips = selectedTracks.map((obj) => obj.arrangementClips);
      selectedTrackClips.forEach((clips) =>
        { clearClipSelectionNames(clips, selection.time_selection_start, selection.time_selection_end); });
    }

    const selectedLanes = selectedObjects.filter(
      (obj): obj is TakeLane<"1.0.0"> => obj instanceof TakeLane);

    if (selectedLanes.length > 0)
    {
      const selectedLaneClips = selectedLanes.map((obj) => obj.clips);
      selectedLaneClips.forEach((clips) =>
        { clearClipSelectionNames(clips, selection.time_selection_start, selection.time_selection_end); });
    }
  });
}

function clearClipSlotsCommand(clipSlots: ClipSlot<"1.0.0">[], context: ExtensionContext<"1.0.0">)
{
  context.withinTransaction(() =>
  { 
    clipSlots.forEach((slot) => { if (slot.clip != null) slot.clip.name = "" });
  });
}

export function activate(activation: ActivationContext)
{
  const context = initialize(activation, "1.0.0");

  context.commands.registerCommand("clearNames.clearTrackArrangementClipNames", (handle: unknown) =>
  {
    const track = context.getObjectFromHandle(handle as Handle, Track);

    context.withinTransaction(() =>
    { 
      clearClipNames(track.arrangementClips); 
      track.takeLanes.forEach((lane) => { clearClipNames(lane.clips); });
    });
  });

  context.commands.registerCommand("clearNames.clearSelectedArrangementClipNames", (arg: unknown) =>
  {
    const selection = arg as ArrangementSelection;

    clearClipSelectionNamesCommand(selection, context);
  });

  context.commands.registerCommand("clearNames.clearTrackClipSlotNames", (handle: unknown) =>
  {
    const track = context.getObjectFromHandle(handle as Handle, Track);

    clearClipSlotsCommand(track.clipSlots, context);
  });

  context.commands.registerCommand("clearNames.clearSelectedClipSlotNames", (arg: unknown) =>
  {
    const selection = arg as ClipSlotSelection;
    const clipSlots = selection.selected_clip_slots.map((handle) => 
      context.getObjectFromHandle(handle, ClipSlot));

    clearClipSlotsCommand(clipSlots, context);
  });

  context.ui.registerContextMenuAction(
    "AudioTrack",
    "Arrangement Clips",
    "clearNames.clearTrackArrangementClipNames"
  );

  context.ui.registerContextMenuAction(
    "MidiTrack",
    "Arrangement Clips",
    "clearNames.clearTrackArrangementClipNames"
  );

  context.ui.registerContextMenuAction(
    "AudioTrack",
    "Session Clips",
    "clearNames.clearTrackClipSlotNames"
  );

  context.ui.registerContextMenuAction(
    "MidiTrack",
    "Session Clips",
    "clearNames.clearTrackClipSlotNames"
  );

  context.ui.registerContextMenuAction(
    "MidiTrack.ArrangementSelection",
    "Selected Clips",
    "clearNames.clearSelectedArrangementClipNames"
  );

  context.ui.registerContextMenuAction(
    "AudioTrack.ArrangementSelection",
    "Selected Clips",
    "clearNames.clearSelectedArrangementClipNames"
  );

  context.ui.registerContextMenuAction(
    "ClipSlotSelection",
    "Selected Clips",
    "clearNames.clearSelectedClipSlotNames"
  );

}
