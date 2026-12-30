window.STELLWERK_ELEMENTS = [
  {
    id: "akzeptor", name: "Akzeptor", slug: "akzeptor",
    attributes: [["Track element", "nein"], ["Bild", "—"], ["ENR", "ja"], ["SW value", "ja"], ["Direction", "ja"]],
    rules: [
      "Created for entries. On single-track lines and in track-change operation, it keeps only one train per direction on the section and lets the neighboring dispatcher release a train after consent at the track end.",
      "It works only with a set entry. A ÜP link is not required, and the button may be placed anywhere, although near the linked entry is sensible.",
      "Replace the automatic ENR with the relevant entry's ENR. The SW text is optional.",
      "Four modes: idle, request, refuse, accept. Request blinks the white/red lamps and rings; refuse briefly shows a steady red light and stops the neighbor's route; accept runs the neighbor's route and clears its signal. After the journey it returns to idle.",
      "Replacement-signal trips and the continue command appear like system trains. Consent for every entry is discouraged."
    ],
    images: ["assets/akzeptor-1.png", "assets/akzeptor-2.png", "assets/akzeptor-3.png", "assets/akzeptor-4.png"]
  },
  {
    id: "anrueckmelder", name: "Anrückmelder", slug: "anrueckmelder",
    attributes: [["Name", "Signal"], ["Bild", "—"], ["Track element", "ja"], ["ENR", "nein"], ["SW value", "nein"], ["Direction", "ja"], ["Second Name row in source", "nein"]],
    rules: [
      "Helps the player recognize that a train passed a point, usually as a reminder to set the entry for the next station.",
      "Install it like a normal track element. Depending on orientation, the sender is below or to the right of the track. It is independent of travel direction."
    ],
    images: ["assets/anrueckmelder-1.png"]
  },
  {
    id: "anrufschranke", name: "Anrufschranke", slug: "anrufschranke",
    attributes: [["Name", "Anrufschranke"], ["Bild", "—"], ["Track element", "ja"], ["ENR", "ja, automatisch, editierbar"], ["SW value", "nein"], ["Direction", "nein"], ["Name", "optional"]],
    rules: [
      "Insert it through the building groups for a multi-track level crossing, choose Anrufschranke, and enter the number of tracks. A background color can also be selected.",
      "It can be occupied by a level-crossing fault. In the editor's fault section it must have a level-crossing call, otherwise the design test reports an error."
    ],
    images: ["assets/anrufschranke-1.png"]
  },
  {
    id: "ausfahrt", name: "Ausfahrt", slug: "ausfahrt",
    attributes: [["Name", "Ausfahrt"], ["Bild", "—"], ["Track element", "ja"], ["ENR", "ja"], ["SW value", "ja"], ["Direction", "ja"]],
    rules: [
      "A train leaves the interlocking in the element's direction. The SW value contains the exit name and is displayed in a fixed position and orientation.",
      "If several exits have the same name, their indications must differ. Text after % is invisible to the player. If entry and exit values match before %, their combined designation must not exceed 30 characters.",
      "Platforms are generally not allowed in ÜP entry/exits and are discouraged in other entry/exits. An Ausfahrt-Zielknopf can make route setting easier."
    ],
    images: ["assets/ausfahrt-1.png"]
  },
  {
    id: "automatikbahnuebergang", name: "Automatikbahnübergang", slug: "automatikbahnuebergang",
    attributes: [["Name", "Automatikbahnübergang"], ["Bild", "—"], ["Track element", "ja"], ["ENR", "ja, automatisch, editierbar"], ["SW value", "nein"], ["Direction", "nein"], ["Name", "optional"]],
    rules: [
      "Found in the level-crossing area. ENR is automatic but editable for grouping. A background color can be applied.",
      "No faults can be entered for it in the game or editor.",
      "A custom name may contain at most 3 characters. Save with Tab or Enter and leave the field inactive. Duplicate names are discouraged.",
      "It starts closing as soon as a route is set over it. No player interaction or reopening times are needed."
    ],
    images: ["assets/automatikbahnuebergang-1.png"]
  },
  {
    id: "bahnsteig", name: "Bahnsteig", slug: "bahnsteig",
    attributes: [["Name", "Bahnsteig"], ["Bild", "—"], ["Track element", "ja"], ["Player visible", "nein"], ["ENR", "nein"], ["SW value", "ja, editierbar"], ["Direction", "ja"]],
    rules: [
      "Marks where the train's front must stop but is invisible in the game. Stopping dissolves the rest of the route.",
      "Departure needs movement authority from the next main or protection signal, a replacement signal, or the continue command. All flags are allowed at platforms.",
      "The SW value gives the track designation. Avoid apostrophes, slashes, ampersands, and angle brackets. Install platforms shortly before signals and generally avoid horizontal platforms.",
      "Platforms are generally not allowed in ÜP entry/exits. If E flags are used, provide signals in both directions.",
      "The alternative-platform search starts with a 5×5 square and expands upward/downward by five fields, not left/right. Editor search widths default to 5 with maximum 20. Use separators to restrict the search.",
      "Platforms connected by a platform area or directly side by side are connected neighbors. A train passing a connected but not simultaneously neighboring platform does not stop there. This supports split tracks and different freight-stop positions."
    ],
    tables: [{ title: "Bahnsteig compared with Haltepunkt", rows: [["Bahnsteig", "Haltepunkt"], ["Route is dissolved when stopping", "Route remains"], ["All flags allowed", "Only A/B/D flags allowed"]] }],
    images: ["assets/bahnsteig-1.png", "assets/bahnsteig-2.png", "assets/bahnsteig-3.png", "assets/bahnsteig-4.png", "assets/bahnsteig-5.png", "assets/bahnsteig-6.png", "assets/bahnsteig-7.png"]
  },
  {
    id: "bahnsteigflaeche", name: "Bahnsteigfläche", slug: "bahnsteigflaeche",
    attributes: [["Name", "Bahnsteigfläche"], ["Bild", "—"], ["Track element", "nein"], ["ENR", "nein"], ["SW value", "ja, optional"], ["Direction", "ja"]],
    rules: [
      "Symbolically marks a platform next to a track and connects platform elements and halt points belonging to the same real platform. If platforms exist on both sides of a track, only one side may be represented.",
      "It is gray by default but can be recolored. An SW value turns it into a text sign; direction controls text orientation.",
      "Alternative-platform search continues upward and downward by five fields. Areas may be interrupted, but a continuous area marked red must exist between platform elements or halt points.",
      "Track changes require 3 minutes advance notice. Split tracks such as 7a/7b and 13a/13b are supported."
    ],
    images: ["assets/bahnsteigflaeche-1.png", "assets/bahnsteigflaeche-2.png", "assets/bahnsteigflaeche-3.png", "assets/bahnsteigflaeche-4.png"]
  },
  {
    id: "bahnuebergang", name: "Bahnübergang", slug: "bahnuebergang",
    attributes: [["Name", "Bahnübergang"], ["Bild", "—"], ["Track element", "ja"], ["ENR", "ja, automatisch, editierbar"], ["SW value", "nein"], ["Direction", "nein"], ["Name", "optional"]],
    rules: [
      "The player must close the level crossing after laying the route. It also appears in assemblies as a multi-track or remotely controlled crossing.",
      "ENR is automatic and editable; crossings with the same ENR are grouped. A background color can be applied.",
      "An optional custom name may contain at most 3 characters. Save with Tab or Enter and leave the field inactive. Duplicate names are discouraged."
    ],
    images: ["assets/bahnuebergang-1.png"]
  },
  {
    id: "bruecke", name: "Brücke", slug: "bruecke",
    attributes: [["Name", "Brücke"], ["Bild", "—"], ["Track element", "ja"], ["ENR", "nein"], ["SW value", "nein"], ["Direction", "nein"]],
    rules: [
      "Represents a non-level crossing.",
      "For a diagonal X crossing, place at least one diagonal bridge element on every side—four in total—otherwise routes will not be recognized. Switches are not allowed."
    ],
    images: ["assets/bruecke-1.png"]
  },
  {
    id: "einfahrt", name: "Einfahrt", slug: "einfahrt",
    attributes: [["Name", "Einfahrt"], ["Bild", "—"], ["Track element", "ja"], ["ENR", "ja"], ["SW value", "ja"], ["Direction", "ja"]],
    rules: [
      "A train enters in the element's direction. The SW value contains the entry name and has a fixed display position and orientation.",
      "Duplicate names need different indications. Text after % is invisible to the player. Combined entry/exit designation must not exceed 30 characters.",
      "No dwarf signal, switch—even a locked one—or level crossing may lie between an entry and the first signal in either direction.",
      "At entry platforms, trains cannot use the R flag or E/P flags at game start; only D and A flags work. In the exit direction, no platform elements may follow the last signal."
    ],
    images: ["assets/einfahrt-1.png"]
  },
  {
    id: "ers-vmax", name: "Ers-Vmax", slug: "ers-vmax",
    attributes: [["Name", "Ers-Vmax"], ["Bild", "—"], ["Track element", "ja"], ["ENR", "nein"], ["SW value", "nein"], ["Direction", "ja"]],
    rules: [
      "Restores a train's speed to the train-template or layout speed after a replacement signal or Vmax setzen.",
      "Place it behind a turnout area. Speed restrictions can be corrected directly behind it with Vmax setzen. It is invisible to players."
    ],
    images: ["assets/ers-vmax-1.png"]
  },
  {
    id: "haltepunkt", name: "Haltepunkt", slug: "haltepunkt",
    attributes: [["Name", "Haltepunkt"], ["Bild", "—"], ["Track element", "ja"], ["Player visible", "nein"], ["ENR", "nein"], ["SW value", "ja, editierbar"], ["Direction", "ja"]],
    rules: [
      "Marks where the train's front must stop but is invisible. The route remains when the train stops.",
      "Departure is at the departure time or with the A flag, regardless of the next signal. Only A, B, and D flags are allowed.",
      "The SW value gives the track designation; all halt points at a halt must use the same value. Avoid special characters in names.",
      "Halt points and platforms may be mixed only when no flags other than A/B/D are used. They may be used in entry/exit areas, but not between ÜP and the exit."
    ],
    tables: [{ title: "Bahnsteig compared with Haltepunkt", rows: [["Bahnsteig", "Haltepunkt"], ["Route is dissolved when stopping", "Route remains"], ["All flags allowed", "Only A/B/D flags allowed"]] }],
    images: ["assets/haltepunkt-1.png"]
  },
  {
    id: "kreuzung", name: "Kreuzung", slug: "kreuzung",
    attributes: [["Name", "Kreuzung (eben)"], ["Bild", "—"], ["Track element", "ja"], ["ENR", "nein"], ["SW value", "nein"], ["Direction", "nein"]],
    rules: ["Represents a level crossing of two rail elements. No additional installation or behavior rules are stated."],
    images: ["assets/kreuzung-1.png"]
  },
  {
    id: "nachbarbahnsteigtrenner", name: "Nachbarbahnsteigtrenner", slug: "nachbarbahnsteigtrenner",
    attributes: [["Name", "Nachbarbahnsteigtrenner"], ["Bild", "—"], ["Track element", "nein"], ["ENR", "nein"], ["SW value", "nein"], ["Direction", "nein"]],
    rules: [
      "Prevents platforms from another station—or platforms not intended as track-change options—from appearing in the neighbor search.",
      "No ENR or SW value is needed and direction is unimportant. It is visible only in the editor, not in the game.",
      "Where possible, separate the whole area above or below with a line. Use the neighboring-platform display to check what is recognized.",
      "Separators can be drawn as lines between operating points."
    ],
    images: ["assets/nachbarbahnsteigtrenner-1.png", "assets/nachbarbahnsteigtrenner-2.png", "assets/nachbarbahnsteigtrenner-3.png", "assets/nachbarbahnsteigtrenner-4.png"]
  },
  {
    id: "schutzsignal", name: "Schutzsignal", slug: "schutzsignal",
    attributes: [["Name", "Schutzsignal"], ["Bild", "—"], ["Track element", "ja"], ["ENR", "ja, automatisch, nicht editierbar"], ["SW value", "nein"], ["Direction", "ja"]],
    rules: [
      "Protection signals, also called shunting or dwarf signals, control shunting movements. Use a Signal-Schutzsignalknopf together with main signals.",
      "They are considered only in their placed direction. ENR is automatic and cannot be changed. Keep at least one field from a same-direction platform or halt point and avoid diagonal tracks or curves.",
      "Only shunting routes to main signals, protection signals, and exits are found. A train route over a protection signal switches it to proceed; it returns to stop as the train passes.",
      "Do not install them as track-end signals or between an entry and the first signal in any direction. Shunting routes in exits with ÜP are prohibited.",
      "A protection signal behind a platform may not turn red when the route is dissolved. If a train departs in the opposite direction, no new route can be set until the signal is manually set to stop with the Sh button."
    ],
    images: ["assets/schutzsignal-1.png"]
  },
  {
    id: "signal", name: "Signal", slug: "signal",
    attributes: [["Name", "Signal"], ["Bild", "—"], ["Track element", "ja"], ["ENR", "ja, automatisch, nicht editierbar"], ["SW value", "nein"], ["Direction", "ja"], ["Name", "optional"]],
    rules: [
      "No same-direction platform or stopping-point element may be directly before or after a signal. Signals should not stand on diagonal sections or curves.",
      "At least one track element must follow every signal. With one following element and head-track detection enabled, it becomes a head-track signal.",
      "Direction determines which trains observe it. ENR is automatic and cannot be edited. Normal routes use red buttons; shunting routes use grey buttons.",
      "Shunting between two main signals, or between a main signal and an exit, requires a Signal-Schutzsignalknopf. Signals can be disturbed.",
      "Main signals can show pre-signals when the mit Vorsignal option is active. The pre-signal shows the next main signal's aspects and remains dark for routes to Zugdeckungssignal or an exit.",
      "A custom name may contain at most 3 characters. Save with Return or Tab with the cursor inactive. Duplicate names are discouraged. Layout settings control route memories, signal side, and track-plan appearance."
    ],
    images: ["assets/signal-1.png", "assets/signal-2.png", "assets/signal-3.png"]
  },
  {
    id: "schutzsignalknopf", name: "Signal-Schutzsignalknopf", slug: "schutzsignalknopf",
    attributes: [["Name", "Signal-Schutzsignalknopf"], ["Bild", "—"], ["Track element", "ja"], ["ENR", "ja, automatisch, editierbar"], ["SW value", "nein"], ["Direction", "ja"]],
    rules: [
      "Extends a main signal with the protection-signal function for shunting moves. It is needed only for shunting between two main signals or from a main signal into an exit.",
      "Install it directly before the associated main signal with the same direction and ENR. Unlike the signal, it may sit directly next to a same-direction platform element.",
      "If a head-track signal with such a button leads no route or only shunting routes to it, the red button is hidden and no protection-signal button is needed."
    ],
    images: ["assets/schutzsignalknopf-1.png", "assets/schutzsignalknopf-2.png", "assets/schutzsignalknopf-3.png", "assets/schutzsignalknopf-4.png"]
  },
  {
    id: "sprung", name: "Sprung", slug: "sprung",
    attributes: [["Name", "Sprung"], ["Bild", "—"], ["Track element", "ja"], ["ENR", "ja, automatisch"], ["SW value", "nein"], ["Direction", "ja"]],
    rules: [
      "Interrupts and reroutes the track, commonly jumping from the right edge to the left of the next line. Its direction matches travel out of the track band.",
      "At the right edge it must point right, and no further track element may follow.",
      "Jumps are linked in pairs by ENR: exactly one other jump has the same ENR, where trains reappear. They normally have opposite directions so the train continues in the same direction.",
      "A jump on both sides of a display can integrate the display into the track band. A target button is useful if routes across the jump are frequent."
    ],
    images: ["assets/sprung-1.png", "assets/sprung-2.png", "assets/sprung-3.png"]
  },
  {
    id: "stitz-display", name: "StiTz-Display", slug: "stitz-display",
    attributes: [["Name", "Telefonnummer von AID"], ["Bild", "—"], ["Track element", "nein"], ["ENR", "nein"], ["SW value", "ja"], ["Direction", "nein"]],
    rules: [
      "Activates when a player with an activated StiTz account enters online mode in a neighboring signal box connected through ÜPs, and goes out when that player leaves. It can instead permanently show the active instance's region-room number.",
      "Enter the signal box's Anlagen ID in SW value. Enter REGION to show the region conference-room number.",
      "Displays can be installed anywhere, but grouping them or placing them near the connected entrance/exit is clearer.",
      "The displayed telephone number is derived from 50000 + Anlagen ID. The correct instance is chosen automatically when dialing."
    ],
    images: ["assets/stitz-display-1.png"]
  },
  {
    id: "text", name: "Text — five variants", slug: "text",
    attributes: [["Note", "The handbook gives a separate parameter table for each text variant"]],
    variants: [
      { name: "Gleisschild", attributes: [["Track element", "ja"], ["Bild", "—"], ["ENR", "nein"], ["SW value", "ja"], ["Direction", "ja"]], rule: "Mounted directly on the rails. Enter the displayed text in SW value; often used for station track numbers.", image: "assets/text-1.png" },
      { name: "Textplatte", attributes: [["Track element", "nein"], ["Bild", "—"], ["ENR", "nein"], ["SW value", "ja"], ["Direction", "ja"]], rule: "Hangs on the signal-box wall. One of two text fields that can be colored. Enter the displayed text in SW value.", image: "assets/text-2.png" },
      { name: "Schildchen", attributes: [["Track element", "nein"], ["Bild", "—"], ["ENR", "nein"], ["SW value", "ja"], ["Direction", "ja"]], rule: "Looks like a Textplatte but is attached to the wall or track-side furniture, with no track element underneath. Enter the text in SW value.", image: "assets/text-3.png" },
      { name: "Ovaltext", attributes: [["Track element", "nein"], ["Bild", "—"], ["ENR", "nein"], ["SW value", "ja"], ["Direction", "ja"]], rule: "Similar to Textplatte but with an oval background. It cannot be colored. Enter the displayed text in SW value.", image: "assets/text-4.png" },
      { name: "Gravur", attributes: [["Track element", "nein"], ["Bild", "—"], ["ENR", "nein"], ["SW value", "ja"], ["Direction", "ja"]], rule: "Directly on the control table or wall, with no background. It can take another color, which also colors the field background. Enter the text in SW value.", image: "assets/text-5.png" }
    ],
    images: []
  },
  {
    id: "uebergabepunkt", name: "Übergabepunkt", slug: "uebergabepunkt",
    attributes: [["Name", "Übergabepunkt"], ["Bild", "—"], ["Track element", "ja"], ["ENR", "ja"], ["SW value", "nein"], ["Direction", "ja"]],
    rules: [
      "Links exits with entrances in other interlockings and is often abbreviated ÜP. Its direction and ENR must match the corresponding exit.",
      "For the player it appears as a distant signal and shows the first neighboring signal's aspect when correctly linked. Exits are linked in the connection editor.",
      "At least one empty track element must be between ÜP and exit. Only empty track may lie between them, except an entry.",
      "All ÜPs from interlocking A to the same B must be connected. Partially linked connections can cause train errors."
    ],
    images: ["assets/uebergabepunkt-1.png"]
  },
  {
    id: "vmax_setzen", name: "Vmax setzen", slug: "vmax_setzen",
    attributes: [["Name", "Vmax setzen"], ["Bild", "—"], ["Track element", "ja"], ["ENR", "nein"], ["SW value", "ja"], ["Direction", "ja"]],
    rules: [
      "Changes a train's speed when it traverses the element. The change lasts until the next Vmax setzen, Ers-Vmax, or exit and applies to all trains in the set direction.",
      "SW values are relative to Solltempo, already the minimum of train-template tempo and layout Vmax. Speed cannot exceed layout Vmax or train-template speed.",
      "An invalid SW value such as +1 is ignored. The tempo is not reset by a platform or halt stop. After Weiterfahren or a replacement signal, sight running overrides maximum speed until the next signal."
    ],
    tables: [{ title: "SW-value rules", rows: [["Value", "Meaning"], ["-X", "Set speed to Solltempo - X"], ["0", "Reset speed to Solltempo"], ["X", "Cap maximum speed at X: speed = min(Solltempo, X)"]] }],
    images: ["assets/vmax_setzen-1.png"]
  },
  {
    id: "vorsignal", name: "Vorsignal", slug: "vorsignal",
    attributes: [["Name", "Vorsignal"], ["Bild", "—"], ["Track element", "ja"], ["ENR", "nein"], ["SW value", "nein"], ["Direction", "ja"], ["Name", "optional"]],
    rules: [
      "Dark by default. When a route passes it, it announces the next main signal's aspect. Only the first pre-signal slows trains; later repeaters have no speed effect.",
      "If the route is canceled after a Fahrt aspect, the train may stop too close to see the signal and then needs a drive-on command.",
      "It may occur multiple times in one route, and main signals can also have pre-signals. Do not install it in exit train routes with or without ÜP because it would remain dark; use Vorsignaltrenner where distant pre-signals should stay dark.",
      "A custom name may contain at most 3 characters. Duplicate names are discouraged.",
      "Distance values are guidelines for average speeds including stops and vary by region. They assume 120 km/h at Tempo 5 and 1,000 m distance. Real distances are usually 950–1,500 m, and 700 m or 400 m on branch lines. Low Vmax values produce shorter distances."
    ],
    tables: [{ title: "Scale and distance guidelines", rows: [["Scale", "Distance"], ["1:64", "10 fields"], ["1:32", "11 fields"], ["1:16", "12 fields"], ["1:8", "14 fields"], ["1:4", "16 fields"], ["1:2", "20 fields"], ["1:1.3", "27 fields"], ["1:1", "at least 40 fields"]] }],
    images: ["assets/vorsignal-1.png"]
  },
  {
    id: "vorsignaltrenner", name: "Vorsignaltrenner", slug: "vorsignaltrenner",
    attributes: [["Name", "Vorsignaltrenner"], ["Bild", "—"], ["Track element", "ja"], ["ENR", "nein"], ["SW value", "nein"], ["Direction", "ja"]],
    rules: [
      "When a route passes over it, all pre-signals before the separator remain dark. This can simulate pre-signals more than 1,500 m before the target not lighting, for example on the opposite track.",
      "The element's direction must match the train's direction of travel."
    ],
    images: ["assets/vorsignaltrenner-1.png"]
  },
  {
    id: "waerterbahnuebergang", name: "Wärterbahnübergang", slug: "waerterbahnuebergang",
    attributes: [["Name", "Wärterbahnübergang"], ["Bild", "—"], ["Track element", "ja"], ["ENR", "ja, automatisch, editierbar"], ["SW value", "nein"], ["Direction", "nein"], ["Name", "optional"]],
    rules: [
      "A level crossing that closes itself after a route is set, but not necessarily immediately. A barrier keeper secures it and no player action is required.",
      "ENR is automatic and editable for grouping. A background color and an optional custom name of at most 3 characters can be used. Duplicate names are discouraged.",
      "Install it close behind signals to avoid long closing times. Too many badly installed crossings can affect gameplay.",
      "Test and online closing times differ. Online times lengthen if the crossing was opened too briefly for car drivers."
    ],
    images: ["assets/automatikbahnuebergang-1.png"]
  },
  {
    id: "weiche", name: "Weiche", slug: "weiche",
    attributes: [["Name", "Weiche n unten/oben"], ["Bild", "—"], ["Track element", "ja"], ["ENR", "nein"], ["SW value", "nein"], ["Direction", "nein"], ["Name", "optional"]],
    rules: [
      "Always select the correct form. Choose Oben when the diverging track goes upward or merges from above; choose Unten when it goes downward or merges from below.",
      "If trains can drive in a circle, server errors can occur.",
      "Y-switches containing a right angle are not permitted because straight and diverging positions cannot be distinguished. The example with only 45° angles at adjacent elements is acceptable.",
      "Diagonal switches are possible, but the straight leg must remain horizontal and the diverging leg diagonal. No 90° angles may arise.",
      "A custom name may contain at most 3 characters. Save with Tab or Enter with the cursor inactive. Duplicate names are discouraged."
    ],
    images: ["assets/weiche-1.png", "assets/weiche-2.png"]
  },
  {
    id: "zielknopf", name: "Zielknopf", slug: "zielknopf",
    attributes: [["Name", "Signal-Zielknopf, Ausfahrt-Zielknopf"], ["Bild", "—"], ["Track element", "ja"], ["ENR", "ja, automatisch, editierbar"], ["SW value", "nein"], ["Direction", "ja"]],
    rules: [
      "Two variants exist: Signal-Zielknopf and Ausfahrt-Zielknopf. They make route setting easier, especially across jumps.",
      "A signal target button is always assigned to a signal; an exit target button to an exit. It must have the same ENR, lie on at least one route ending at the target, and have no switches between it and the target.",
      "Direction has no meaning. Run the route afterward. The editor shows ENR but the game has no label, so place it where players can identify the target. It can cover signal labeling."
    ],
    images: ["assets/zielknopf-1.png", "assets/zielknopf-2.png"]
  },
  {
    id: "zugdeckungssignal", name: "Zugdeckungssignal", slug: "zugdeckungssignal",
    attributes: [["Name", "Zugdeckungssignal"], ["Bild", "—"], ["Track element", "ja"], ["ENR", "ja, automatisch, nicht editierbar"], ["SW value", "nein"], ["Direction", "ja"]],
    rules: [
      "Divides a platform track into sections, for example to increase train sequence or divide a track for multiple trains.",
      "Multiple Zugdeckungssignale may be installed in one route. Like signals, at least one same-direction platform or halt-point field must be separated.",
      "They are not route start/end points; they only interrupt train routes. The route is set normally up to the next main signal even if red.",
      "No switches or protection signals may stand between the Zugdeckungssignal and next main signal in the travel direction. Shunting routes cannot be set over red Zugdeckungssignale.",
      "The signal box needs at least one protection signal or Signal-Schutzsignalknopf so the Sh button is available. Install only in connection with platforms.",
      "When coupling trains at a platform, the second train must not have a platform stop before the Zugdeckungssignal. Auto FS elements starting at a signal reachable through it are not always triggered and are not recommended."
    ],
    images: ["assets/zugdeckungssignal-1.png"],
    missingImages: [
      "https://doku.stellwerksim.de/_media/stellwerksim:erbauer:anlagen:signal_zugdeckung.png",
      "https://doku.stellwerksim.de/_media/stellwerksim:erbauer:anlagen:signal_zugdeckung_doppelt.png"
    ]
  },
  {
    id: "zugdisplay", name: "Zugdisplay", slug: "zugdisplay",
    attributes: [["Name", "Display"], ["Bild", "—"], ["Track element", "nein"], ["ENR", "nein"], ["SW value", "ja"], ["Direction", "nein"]],
    rules: [
      "Activated by traversing a display contact, stopping at a platform element, or announcing a train in an incoming route. It goes out about 5 seconds after the trigger element is completely left.",
      "For route-linked displays, it lights when the train's leading end traverses the route and goes out when the train completely leaves. A following train automatically replaces the displayed name.",
      "Only numeric values can be shown. Display size is set by character count from 2–8 through the E-element menu.",
      "Give it a meaningful name for wiring. Incoming-route-linked displays show the train name from entry until the route element is left.",
      "It works only for train routes, not shunting routes. Overlapping trigger sequences have unpredictable, undocumented behavior. Enable display connections in settings, then click a display to highlight connected elements and coordinates."
    ],
    images: ["assets/zugdisplay-1.png", "assets/zugdisplay-2.png"]
  }
];
