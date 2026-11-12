/**
 * Authored storyboards, keyed by the exact registry category/name. No regex matching
 * or category fallback: new artwork must get an explicit entry before publication.
 * Columns: name | gesture[:amplitude] | Lined path groups | Filled path groups | intent.
 * Commas/ranges join connected paths; semicolons identify independent moving parts.
 * `*` keeps compound artwork intact. `-` means that style is absent in the registry.
 * A style column may override the gesture for that style only, e.g. `*@nod:18`.
 */
export const CATALOG: Record<string, string> = {
Brand: `
Airbnb|breathe:0.05|*|*|A quiet welcome, keeping the continuous mark intact.
Amex|shine|*|*|One restrained highlight across the complete wordmark.
Angular|tap:0.06|*|*|A crisp shield confirmation with no detached letter.
App Store|tap:0.07|*|*|A compact launch response; the three tools stay connected.
Apple|nod:-5|*|*|A small nod that keeps the leaf aligned with the apple.
Asana|dots:0.9|0;1;2|0;1;2|Three tasks rise in a compact round of completion.
Atom|orbit|*|*|The complete atom makes one smooth revolution.
Behance|shine|*|*|A brief emphasis without moving individual letter strokes.
Bumble|sway:5|*|*|A gentle conversational sway of the intact mark.
Codepen|nod:7|*|*|A small dimensional turn with all cube edges connected.
Devicon|tap:0.05|*|*|A concise developer-tool acknowledgement.
Discord|sway:6|*|*|A friendly controller-like nod without separating the eyes.
Dribbble|roll:18|*|*|A short basketball roll with its seams attached.
Dropbox|assemble|*|*|The box facets light in sequence without drifting apart.
Facebook Messanger|hop:1|*|*|A short message arrival with the lightning retained.
Facebook|tap:0.04|*|*|A measured confirmation that preserves the letterform.
Figma|assemble|*|*|The five modules answer in reading order.
Firebase|flicker:0.08|*|*|A restrained flame stretch anchored at the base.
Flickr|dots:0.6|1;2|0;1|A soft two-dot response, preserving the enclosure.
Framer|nod:-5|*|*|A compact tilt with the angular construction held together.
Github|breathe:0.045|*|*|A quiet response from the intact silhouette.
Gitlab|tap:0.06|*|*|A crisp fox-shaped acknowledgement with joined facets.
Google Analytics|bars:0.22|*|*|The analytics columns rise from their own baselines.
Google|nod:6|*|*|A subtle turn that keeps the G readable.
IGTV|sway:5|*|*|A television-like sway without breaking the glyph.
Instagram Reels|tap:0.05|*|*|A short clapper-like response, preserving the complete logo.
Instagram Shop|hop:0.8|*|*|A light shopping-bag lift with the logo retained.
Instagram|shutter|1|0|The camera lens closes briefly inside its stable housing.
Jira|tap:0.05|*|*|A compact workflow acknowledgement.
Linkedin|shine|*|*|A restrained highlight with the wordmark kept readable.
Mastercard|breathe:0.04|*|*|Both circles breathe as one to retain their overlap.
Medium|shine|*|*|One readable wordmark emphasis without letter distortion.
Notion|nod:-4|*|*|A small notebook-like nod with all letter edges joined.
PayPal|nod:-5|*|*|The overlapping letters move as a single mark.
Pinterest|hop:0.7|*|*|A compact pin-like lift.
Play Store|right:0.9|*|*|A short forward cue with all triangle facets joined.
React|orbit|*|*|One complete orbit while retaining the atom geometry.
Sketch|shine|*|*|A restrained glint across the diamond facets.
Skype|sway:5|*|*|A friendly call-like sway of the complete mark.
Snapchat|float:0.8|*|*|A quiet ghost-like hover and return.
Spotify|signal|0;1;2|*|The broadcast arcs answer from the source outward.
Telegram|up-right:1.3|*|*|A brief paper-plane dispatch and return.
TikTok|sway:6|*|-|A short musical sway with the note intact.
Tinder|flicker:0.09|*|*|A small flame stretch from its base.
Twitch|hop:0.8|*|*|A compact chat arrival without disconnected letter details.
Twitter|up-right:1.1|*|*|A short upward flight cue.
Visa|shine|*|*|A readable payment confirmation with no mirrored letters.
Vkontakte|shine|*|*|A brief intact-wordmark highlight.
Vue Js|tap:0.06|*|*|A crisp response with both nested V shapes aligned.
Webflow|right:0.8|*|*|A short flow to the right and a clean return.
WhatsApp|sway:5|*|*|A gentle call response with the handset inside its bubble.
YouTube|tap:0.06|*|*|A concise play acknowledgement that keeps the triangle centered.
Tiktok|sway:6|-|*|A short musical sway with the note intact.
`,
Devices: `
Address Book|rows|4;5;6|*|The contact details appear in reading order; binding stays fixed.
AirPlay|up:1|1|-|The casting triangle lifts toward the stationary display.
AirPods|hop:0.7|*|-|The complete case lifts gently with its status light attached.
Apple Watch|clock|4,5|*|The hands advance while the watch body and straps remain still.
Archive|down:0.8|1|1|The drawer gives a short receiving motion.
At Sign|nod:10|*|-|A small intact turn without mirroring the address symbol.
Battery Low|low|2;3|*|The remaining charge gives two restrained warning pulses.
Battery|charge|2;3;4;5|*|Charge segments light from the bottom upward.
Bluetooth|pulse:0.05|*|*|A concise pairing pulse with the runes intact.
Camera|shutter|1|0|The lens closes briefly inside the stationary camera body.
Chat Bubbles|typing|1;2;3|-|Typing dots answer inside the unmoving conversation bubbles.
Clipboard|rows|2;3;4|*|The checklist resolves beneath a stable clip.
Cloud Check|check|1|-|The check writes inside the cloud without moving its outline.
Cloud Filled|float:0.85|*|*|A slow, shallow drift and return.
Cloud Off|off|0,1;2|*|The cloud dims while the slash strikes through it. Filled: the fused silhouette gives one muted pulse.
Cloud Server|signal|1;2| - |The server rows respond inside the fixed cloud.
Desktop Monitor|screen|0|*|A single screen wake while the stand remains planted.
Display|screen|0|*|A quiet display wake, with the support held still.
Drone|drone|0;1;2;3|*|The drone lifts into a hover while each rotor pulses in turn. Filled: the fused silhouette lifts as one.
Envelope Closed|flap|1|0|The top flap folds inward from its top edge.
Envelope Open|up:0.8|0,5,6|3|The letter lifts from the stationary envelope.
Folder Connect|signal|3|*|The connection node acknowledges beneath the fixed folder.
Globe|nod:9|*|-|A shallow globe turn with land contours attached.
Hard Drive|shine|2|1|A brief drive activity response at the indicator.
Headphones|drum:0.08|0;1|*|The earcups answer to a short beat while the headband stays still.
Headset|drum:0.07|0;1|*|Two quiet earcup beats with the headset intact.
Inbox|down:1.3|2,3,4|0|The incoming item settles toward the tray.
Joystick|sway:10|1,2|*|The stick rocks about its base; the controller stays planted.
Keyboard|typing|1;2;3;4;5;6;7|*|Keys press in a short reading-order sequence.
Keypad|typing|1;2;3;4;5;6;7;8;9;10|*|A compact number-entry sequence inside a stable keypad.
Kindle|rows|2;3;4|*|Reading lines resolve inside the fixed device.
Lamp|shine|0|1|The lamp gives a single soft light pulse.
Microchip|pulse:0.07|0|0|The core responds inside its stationary pin frame.
Microphone|drum:0.06|1|0|A short recording pulse in the capsule, keeping its stand still.
Mobile Phone|sway:5|*|-|A restrained incoming-call vibration.
Mouse|down:0.8|1|*|The scroll wheel nudges downward inside the mouse.
NFC|signal|3;4;5|0;1|Contactless waves travel outward from the source.
Online Status|signal|0;1;2;3;4|*|The status signal travels from the center outward.
Paper Plane|up-right:1.8|*|*|A compact dispatch with a slight return anticipation.
Phone Incoming|down-left:1.2|1,2,3|-|The incoming arrow travels toward the stationary handset.
Phone Outgoing|up-right:1.2|1,2,3|-|The outgoing arrow travels away from the stationary handset.
Phone|ring:8|*|*|A compact handset ring with a decaying swing.
Podcast|signal|0;1|2;3|Broadcast arcs respond outside the still presenter.
Power Socket|pulse:0.045|*|*|A single connected-power acknowledgement.
Printer|down:0.9|2,3,4|*|The printed page advances beneath the fixed housing.
Projector|shutter|2|0|The projector lens opens and settles with the ceiling mount still.
Quill|write:5|1,2|1,2,4,5|The feather writes about its tip; the ink mark stays put.
RSS Feed|signal|0;1|*|Broadcast arcs illuminate from the inner arc outward.
Radio|drum:0.08|1|*|The speaker answers to a short beat inside its housing.
Reply All|left:1.3|*|-|Both return arrows travel together with their connected tail.
Reply|left:1.3|*|-|The intact reply arrow gives a clear backward cue.
Router|signal|7;8;9|0;1;2|Broadcast waves answer above the stationary router.
SD Card Alternate|shine|1;2;3|-|The contact pins acknowledge without moving the card.
SD Card|shine|1;2;3|*|A short contact response preserves the card outline.
Scanner|scan|2|0|The scan line passes across the stationary scanner bed.
Server Connect|signal|2;5;9|0;1|Activity indicators respond before the connection node.
Server Download|down:1.1|6,7,8|1|The download arrow moves below the still server stack.
Server Lock|signal|2;5;8|-|The three server indicators confirm a protected connection.
Server Upload|up:1.1|6,7,8|1|The upload arrow moves toward the still server stack.
Smartwatch Round|clock|4,5|-|The hands advance inside the fixed round case.
Speaker|drum:0.1|1;2|0;1|The speaker cones pulse without moving the enclosure.
Speech Bubble|typing|0;1;2|*|Three typing dots respond within a stable bubble.
Storage Drive|rotate:90|1,2,3|-|The platter and its hub turn together inside the drive.
Sync Alert|alert|3,4|-|The alert blinks while the sync contour keeps its alignment.
TV|screen|3|*|The screen wakes briefly while antenna and legs stay still.
USB Drive|up:0.8|*|*|A short insertion cue along the connector axis.
USB Port|signal|3;4;5;6|*|The connector endpoints acknowledge a data transfer.
Video Camera|rotate:90|2;3|-|Both film reels turn in place over the fixed camera.
Webcam|shutter|3|0|A compact lens shutter response on a stationary stand.
Wi-Fi Alert|alert|5,6|-|The alert badge responds; wireless arcs remain readable.
Wi-Fi Check|check|0|-|The connection check writes inside its badge.
Wi-Fi Issues|alert|5,6|-|The question mark gives a short restrained warning.
Wi-Fi|signal|0;1;2|-|The wireless signal answers from the dot outward.
iMac|screen|1|*|A single display wake keeps the foot and chin still.
2 Speech Bubbles (Chat)|conversation|-|0;1|The two intact bubbles answer one another.
@|nod:10|-|*|A shallow intact turn keeps the address symbol readable.
Airplay|up:1|-|1|The casting triangle lifts toward the still display.
Airpods|flap|-|1|The case lid folds slightly from its hinge.
Cloud + Server|signal|-|3;4|Server indicators respond inside the stationary cloud.
Cloud Checkmark|tap:0.06|-|*|The merged cloud and check give one coherent confirmation.
Earth Globe|nod:9|-|*|A shallow turn preserves the complete globe silhouette.
Mobile Phone (iPhone Shape)|sway:5|-|*|A restrained incoming-call vibration of the intact phone.
Phone With Arrow (Incoming Call)|down-left:1.2|-|0|The incoming arrow approaches the stationary handset.
Phone With Arrow (Outcoing Call)|up-right:1.2|-|0|The outgoing arrow leaves the stationary handset.
Reply All Arrow|left:1.3|-|*|A short backward cue from the intact compound arrow.
Reply Arrow|left:1.3|-|*|The reply silhouette moves left and returns cleanly.
Round Smart Watch|nod:5|-|*|A subtle wrist-like nod preserves the merged watch artwork.
SD Card-1|pulse:0.06|-|0|The memory label acknowledges within the card.
Server Locker|signal|-|0;1;2|Server rows acknowledge in vertical order.
Storage (Hard Drive)|rotate:90|-|0|The platter turns within the fixed drive housing.
Sync Prompt (Alert)|alert|-|3,4|The alert blinks inside the fixed sync contour.
Video Cam|nod:-5|-|*|A compact recording acknowledgement keeps the camera joined.
Wifi Alert|alert|-|0|The warning badge responds inside the still wireless frame.
Wifi Check|tap:0.08|-|0|A short connection confirmation within its badge.
Wifi Issues|alert|-|0|A restrained issue pulse keeps the wireless symbol stable.
Wifi|pulse:0.05|-|*|A gentle signal acknowledgement preserves the merged waves.
`,
Interface: `
3D Cube|nod:9|*|*|A small dimensional turn keeps all three faces connected.
Accessibility|sway:6|1,2,3,4|*|A friendly wave within the stationary outer circle.
Airplay|signal|0;1;2|0;1|The casting waves travel out from the source.
Alarm Bell Off|bell-off|0-3;4|*|The silenced bell tries a small ring while the slash strikes through it. Filled: the fused silhouette gives one muted pulse.
Alarm Bell Snooze|ring:6|0,1;2|0;1|A soft bell sway lets the snooze mark remain legible.
Alarm Bell|bell|0,1;2|1;0|The bell swings about its crown and the clapper follows.
Align Center|rows|1;2|*|Content resolves around the stationary alignment guide.
Align Left|left:0.8|1;2|1;2|The two blocks move toward their stationary left guide.
Align Right|right:0.8|1;2|1;2|The two blocks move toward their stationary right guide.
Alt (Keyboard Sign)|press|0,1|*|A concise keyboard press within the keycap.
Arrow Down|down:1.6|1,2,3|*|The arrow points downward within its stable ring.
Arrow Expand|expand|1,2,3;4,5,6|*|Opposite arrowheads separate along the diagonal inside the ring.
Arrow Left & Right|split-x|2,3;0,1|*|Each joined arrowhead travels in its own direction.
Arrow Left|left:1.6|1,2,3|*|The arrow points left within its stable ring.
Arrow Right|right:1.6|1,2,3|*|The arrow points right within its stable ring.
Arrow Up & Down|split-y|0,1;2,3|*|Joined arrowheads separate vertically and return.
Arrow Up|up:1.6|1,2,3|*|The arrow points upward within its stable ring.
Attachment|swing:6|*|*|A small paperclip swing from its top attachment.
Bin|lid|1,2|*|The lid tips from its left hinge; the bin stays planted.
Blackboard|rows|4;5;6;7|0|The board contents answer while the easel remains still.
Book (Closed)|nod:-5|*|*|A compact book tilt preserves the spine and cover.
Book Open|book|2,3,4,5|*|The right page folds a little toward the center seam.
Bookmark|down:1.1|*|*|A concise insertion into the page and return.
Browser Window|screen|1|1|The content pane wakes beneath a still browser bar.
Bullet List|rows|1,2;3,4;5,6|*|Each bullet travels with its own line in reading order.
Burger Icon (Lines)|rows|*|*|Three menu strokes resolve from the top downward.
Calendar|typing|4;5;6;7;8;9;10;11;12;13;14|*|Date cells acknowledge in reading order beneath fixed bindings.
Certificate|twinkle:0.1|3|0|The seal acknowledges above the stationary ribbons.
Checkmark (Circle)|check|1;2|*|The short stroke writes before the long stroke; the ring stays still.
Checkmark|check|0;1|-|The short stroke leads into the longer confirmation stroke.
Chevron Down|down:1.1|1|*|The chevron dips inside its fixed ring.
Chevron Left|left:1.1|1|*|The chevron moves left inside its fixed ring.
Chevron Right|right:1.1|1|*|The chevron moves right inside its fixed ring.
Chevron Up|up:1.1|1|*|The chevron rises inside its fixed ring.
Clock|clock|5,6|*|The hands advance together around the clock face.
Cloud|float:0.8|*|*|A shallow cloud drift and return.
Cmd (Keyboard Sign)|press|0|*|A short command-key press keeps the looped symbol intact.
Code|rows|3,4;7;5,6|1|The two brackets and slash resolve inside the fixed editor.
Crosshairs|pulse:0.12|5|0|The center acquires a target inside the stationary reticle.
Cursor Click|click|0,1;2,3,4,5,6|5;0,1,2,3,4|The cursor presses once, followed by a short ray response.
Cursor|up-left:0.9|*|*|A short precise pointer movement.
Dashboard|needle:24|1,2|*|The needle makes one compact gauge sweep.
Database|signal|1;2;3;4|*|A short data acknowledgement travels through the stack.
Download|down:1.5|2,3,4|1|Only the incoming arrow travels toward its tray.
Drag N Drop|up-right:1.2|0,1|6|The item moves toward the fixed drop target.
Eraser|left:1.1|0,1|*|The eraser strokes once along its stationary baseline.
Eye Off|off|0-2;3|*|The eye dims while the slash draws across it, the way visibility is switched off. Filled: the fused silhouette gives one muted pulse.
Eye|eye|*|*|The complete eye blinks about its horizontal center.
Face Id|scan|4;5|4;5|The face is scanned inside the fixed corner brackets.
Fingerprint Scan|scan|4;5;6;7;8|4;5;6;7;8|Ridges resolve from the core inside stationary scan corners.
Fingerprint|scan|*|*|Fingerprint ridges resolve without changing their geometry.
Fire|flicker:0.1|0;1|*|The inner and outer flames stretch from their bases.
Flag|flag|0,2|1|Only the fabric flexes; the pole stays planted.
Flash Off|off|0,1;2|*|The bolt dims while the slash strikes through it. Filled: the fused silhouette gives one muted pulse.
Flash|spark|*|*|Two short light pulses with a clean resting silhouette.
Floppy Disk|down:0.6|1|*|The save panel seats into the stationary disk housing.
Folder|flap|1|*|The front cover folds a little about its lower edge.
GIF|shine|1,2,3|*|A short readable label acknowledgement.
Hand|ring:10|0,1,2|*|The hand waves inside the stationary circle.
Hash|tap:0.08|1,2,3,4|*|The hash acknowledges while its enclosure stays still.
Heart|heart|*|*|A quick double heartbeat with a softer second beat.
Home|door|0|*|The doorway folds slightly inside the stable house.
Hourglass|rotate:180|*|*|The complete hourglass turns without detaching its sand.
Hyperlink|sway:5|*|*|Both chain links rock as a connected pair.
Image (Single)|twinkle:0.12|2|*|The sun glints inside the still image frame.
Images|hop:0.65|0,2,3|2|The complete front image lifts from the rear image.
Information|pulse:0.08|0,1|*|The information glyph acknowledges within its stable ring.
Keyhole|needle:-12|1|*|A small key-turn cue inside the fixed lock surround.
Layers|layers|0;1;2|-|Layer spacing opens subtly from bottom to top.
Layout Grid|assemble|*|*|Four modules answer in reading order.
Lifebuoy|rotate:90|*|*|The buoy turns one quarter, landing on its own four-fold symmetry.
List|rows|1;2;3|*|The content lines resolve top to bottom inside their frame.
Loading|loading|*|*|A continuous even-speed rotation reserved for loading.
Location|hop:1.5|*|*|The complete location pin lifts and settles.
Lock (Close)|lock|1|*|The shackle seats downward into the fixed body.
Lock (Open)|unlock|1|*|The shackle lifts out of the fixed lock body.
Login|left:1.4|1,2,3|1|The arrow travels into the stationary doorway.
Logout|right:1.4|1,2,3|0|The arrow travels out of the stationary doorway.
Loop|cycle|2;0,1|*@nod:12|The loop track redraws and its arrowhead hands off in the travel direction. Filled: the fused silhouette makes a short returning turn.
Magic Wand|wand|0,1;2,3,4|3;0,1,2,4|The wand flicks first and its sparks follow.
Megaphone|signal|5;6;7|0,1,2,3,5,6|The sound rays answer while the horn stays intact.
Menu Icon (3 Dots Horizontal)|dots:1.2|*|*|A compact left-to-right wave of dots.
Menu Icon (3 Dots Vertical)|dots:0.85|*|*|A short top-to-bottom dot sequence.
Mortarboard|swing:7|2,3,4|*|The tassel swings beneath a stable cap.
Navigation|needle:16|1|0|The pointer searches briefly within its fixed surround.
Number List|rows|5,2;0,4;1,3|*|Each number stays paired with its content row.
Password|typing|0;1;2|*|Three password dots acknowledge in order.
Pause (Circle)|bars:0.2|1;2|*|Pause bars compress slightly inside the stationary ring.
Pause (Normal)|bars:0.18|0;1|0;1|The two bars give a short paired stop response.
Pencil|write:5|*|*|A short writing gesture pivots about the pencil tip.
Pin|down:0.8|*|*|The pin seats downward as one connected object.
Play (Circle)|right:0.75|1|*|The play triangle gives a short forward cue within its ring.
Play (Normal)|right:1|*|*|A concise forward playback cue.
Power Off|pulse:0.06|*|*|A quiet power acknowledgement with both strokes joined.
Puzzle|assemble|*|*|The pieces acknowledge in order without opening their seams.
Repeat|split-x|0,1;2,3|*@nod:15|Both arrowheads push along their track, top to the left and bottom to the right. Filled: the fused silhouette makes a short returning turn.
Rocket|up:2|*|*|The vertically drawn rocket makes a compact upward launch.
Scissors|snip|0,1;2,3|*|The paired blades close around their shared pivot.
Search (Normal)|search|*|*|A small searching sweep keeps the handle attached.
Settings Gear|gear|1;0|1;0|The teeth turn while the hub gives a delayed acknowledgement.
Settings Slider|sliders|2;5;8|0;1;2|Slider controls answer in alternating directions.
Share|signal|0;1;2|0;1;2|The source node acknowledges before its two destinations.
Shield|breathe:0.045|*|*|A compact protective response with the silhouette intact.
Smiley Happy|happy|2,3;1|*|A quick eye blink followed by a small smile response.
Smiley Sad|sad|2,3;1|*|A slower blink and a restrained downward expression.
Stopwatch|clock|4,5|*|The timer hand advances within the stationary case.
Sun|sun|1,2,3,4,5,6,7,8;0|0,1,2,3,4,5,6,7,8,9,10,11,12,14,15,16;13|The rays rotate around a softly responding core.
Synchronize|split-y|2-4;0,1,5|*@nod:18|The two arrows slide past each other in their travel directions, like data swapping. Filled: the fused silhouette makes a short sync sweep.
Tags|swing:8|*|*|The complete tag swings about its punched corner.
Text Block|rows|*|*|Text strokes resolve in reading order.
Text Centered|rows|*|*|Centered text resolves around its existing alignment.
Text Left|rows|*|*|Left-aligned text resolves without shifting its baseline.
Text Right|rows|*|*|Right-aligned text resolves without shifting its baseline.
Thumbs Down|nod:9|*|*|A small downward wrist cue with the cuff attached.
Thumbs Up|nod:-9|*|*|A small approving wrist cue with the cuff attached.
Time Clock|clock|1,2|*|The two hands advance inside the fixed ring.
Touch Id|scan|0;1;2;3;4|*|The ridges resolve inside a stationary outer ring.
Trash|lid|1,2|1|The complete lid tilts from its left edge; the body stays still.
Unlink|split-diagonal|0;1|1;0|The two broken links separate along their shared axis.
Upload|up:1.5|4,5,6|0|Only the upload arrow travels away from its tray.
User 1|nod:-6|0|0|The head gives a small greeting above stable shoulders.
User 2|nod:5|0|*|A small profile acknowledgement inside its surround.
User 3|hop:0.65|4,5|4,5|The complete user responds inside stationary focus corners.
User 4|nod:-5|1|*|The head nods within the stationary profile ring.
Users|conversation|0,1;2,3|0,1,2;3,4|The two intact people acknowledge one another in sequence.
Voice Id|bars:0.3|2;3;4;5;6|*|Voice bars answer inside the stationary capture brackets.
X-Mark (Circle)|cross|1,2|*|The joined cross turns a quarter-step inside its ring.
X-Mark (Normal)|cross|*|*|The joined cross gives a compact quarter-turn response.
Zoom (Minus)|pulse:0.1|2|*|The minus acknowledges inside the still magnifier.
Zoom (Plus)|pulse:0.1|2,3|*|The joined plus acknowledges inside the still magnifier.
Checkmark (Normal)|tap:0.09|-|*|A concise confirmation preserves the merged filled tick.
Layer|layers|-|0;1;2|Layer spacing opens subtly from bottom to top.
`,
Ecommerce: `
%|tap:0.09|0,1,2|*|The percentage acknowledges inside its stable surround.
Barcode|scan|2;3;4;5;6|2;3;4;5;6|A scan response crosses the bars inside fixed brackets.
Cap|nod:-6|*|*|A small greeting tilt keeps the cap seams attached.
Close Sign|sign:5|*|*|The complete hanging sign swings from its top fixing.
Delivery Truck|vehicle|4;5|5;6|The truck rolls right while both wheels turn in place.
Discount Bubble|tap:0.09|0,1,2|*|The offer acknowledges inside its stationary bubble.
Discount Coupon|tap:0.08|1,2,3|*|The discount symbol responds inside the coupon outline.
Filter|down:0.7|*|*|A short funnel-directed filtering cue.
Free Badge|shine|0,1,2,3|0|The badge label highlights once without separating letters.
Hoodie|sway:4|*|*|The garment sways as one, preserving seams and drawstrings.
New Badge|tap:0.07|3,4,5|2|The new label gives one concise announcement inside its badge.
Open Sign|sign:7|*|*|The intact open sign swings gently from its top fixing.
Parcel 1|hop:0.8|*|*|The taped package lifts as one connected object.
Parcel 2|nod:5|*|*|A small inspection turn keeps the box faces connected.
Parcel 3|hop:0.65|*|*|The complete stack lifts without separating package edges.
Present|gift|2,3,6,7|*|The lid and bow rise together above the stationary gift body.
Price Tag|tag:9|*|*|The intact price tag swings around its punched corner.
Receipt|rows|2;3;4|*|Receipt entries resolve beneath the fixed paper outline.
Shirt|sway:4|*|*|The shirt gives a shallow hanger-like sway.
Shoe|nod:-7|*|*|The shoe tips slightly about its heel.
Shop|awning|1,2,3,4|1,2,3|The awning flexes from its upper edge; the shop stays planted.
Shopping Bag With Checkmark 1|check|2|*|The confirmation writes inside the still bag.
Shopping Bag With Checkmark 2|check|5|-|The confirmation writes while the complete bag stays still.
Shopping Bag With Checkmark 3|check|4|*|The confirmation responds without detaching the side gusset.
Shopping Bag With Heart|heart|2|*|The heart beats inside the stationary shopping bag.
Shopping Basket|hop:0.8|*|*|The full basket lifts with its handle attached.
Shopping Cart|vehicle|0;1|*|A compact roll keeps the handle and basket connected.
Shopping List|rows|1,2;3,4;5,6|*|Each bullet stays with its own item as the list resolves.
Shopping Bag With Checkmark 4|tap:0.07|-|*|The filled bag confirms as a single joined object.
`,
Finance: `
ATM|down:0.9|1,2,3|0|The note advances from the stationary cash dispenser.
Arrow Down (-135°)|down-left:1.3|0,1,2|*|The joined arrow follows its drawn diagonal inside the ring.
Arrow Up (+40°)|up-right:1.3|0,1,2|*|The joined arrow follows its drawn diagonal inside the ring.
Bank Vault|rotate:90|1,2,3,4,5|0|The complete locking wheel turns inside the stable vault door.
Bank|breathe:0.035|*|*|A measured response keeps roof, columns, and foundation together.
Bar Chart Down With Border|bars-down:0.25|0;1;2|*|Bars compress in reading order inside a stationary border.
Bar Chart Down|bars-down:0.3|*|*|Columns settle from left to right against their own baselines.
Bar Chart Up With Border|bars:0.3|0;1;2|*|Bars rise in reading order inside a stationary border.
Bar Chart Up|bars:0.35|*|*|Columns rise from their own baselines with a compact stagger.
Binance Coin|coin:0.18|*|*|A shallow coin turn keeps the currency mark readable.
Bitcoin|coin:0.2|*|*|A shallow coin turn preserves the complete currency letter.
Blockchain|signal|7;8;9|0|The connected nodes acknowledge a short data handoff.
Buy|down-left:0.8|0,1,2|0|The buy arrow moves toward the stationary coin.
Calculator|typing|2;3;4;5|0|A short calculation sequence keeps the keypad housing still.
Candlesticks Chart Avarage|candles:0.2|*|*|Each candlestick moves with both of its wicks attached.
Candlesticks Chart Down|candles:0.25|*|*|Each complete candle settles in a descending reading sequence.
Candlesticks Chart Up|candles:0.28|*|*|Each complete candle rises without detaching its wicks.
Cash|breathe:0.04|*|*|The banknote and its printed details respond together.
Code Scanner|scan|2|2|The code acknowledges within the fixed scan brackets.
Creditcard|right:0.8|*|*|A short card-swipe cue keeps the stripe attached.
Deposit|down:1.2|0,1,2|0|The arrow moves toward the fixed deposit tray.
Diamond Hands|breathe:0.045|*|*|A compact hold response retains the complete hand silhouette.
Diamond|twinkle:0.1|0,1,2,3,4,5|0,1,2,3,4,5|The joined gemstone glints inside its fixed ring.
Dogecoin|coin:0.17|*|*|A shallow intact coin turn.
Dollar|coin:0.18|*|*|The complete coin turns slightly without mirroring the dollar.
Ethereum|coin:0.16|*|*|A shallow coin turn keeps the diamond symbol joined.
Euro|coin:0.17|*|*|A shallow intact coin turn with a readable euro.
Exchange-Swap|split-x|0;1|*|The paired exchange arrows answer in opposite directions.
Gold Bars|twinkle:0.12|3;4;5|0;1;2|The small glints answer above the fixed gold stack.
Invoice|rows|4;5;6|*|Invoice lines resolve inside the stationary paper silhouette.
Line Chart Down With Border|trace|4|*|The falling trend traces inside its stationary border.
Line Chart Down|trace|3|3|The trend line resolves while its nodes keep their position.
Line Chart Up With Border|trace|4|*|The rising trend traces inside its stationary border.
Line Chart Up|trace|3|3|The trend line resolves while its nodes remain planted.
Litecoin|coin:0.19|*|*|A shallow coin turn keeps its lettering readable.
Mobile Pay|right:0.7|1,2,3|2|The payment card taps toward the stationary phone.
NFC|signal|3;4;5|0;1|Contactless waves travel out from the fixed payment source.
Pie Chart 25-75|up-right:0.6|1|1|The small quarter separates slightly from the fixed main sector.
Pie Chart 50-50|split-x:0.5|0;1|0;1|Both halves separate just enough to reveal the split.
Piggybank|down:1|0|0|The coin drops toward the slot; the pig remains still.
Polkadot|coin:0.16|*|*|A readable shallow coin turn.
Pound|coin:0.18|*|*|A shallow intact coin turn preserves the pound mark.
Rupee|coin:0.17|*|*|A shallow intact coin turn preserves the rupee mark.
Sell|up-right:0.8|0,2,3|0,4|The sell arrow travels away from the stationary coin.
Transfer|split-x:0.8|0;1|*|The transfer arrows move in opposite directions and return.
Wallet|up:0.65|1,3|*|The notes lift slightly from the stationary wallet.
Withdrawal|up:1.2|0,1,2|0|The arrow travels away from the stationary cash tray.
XRP|coin:0.16|*|*|A shallow turn preserves the joined currency silhouette.
Yen|coin:0.18|*|*|The complete coin turns slightly with a readable yen mark.
Coins|shine|-|0;1;2;3;4;5|A short highlight travels through the stationary coin stack.
`,
Food: `
Bread Slice|hop:0.7|*|*|A compact toast-like rise keeps every crumb attached.
Breakfast Bowl|sway:3|*|*|A gentle serving motion preserves the bowl and ingredients.
Burger|squash:0.08|*|*|A compact soft compression keeps all fillings together.
Candy|nod:9|*|*|The wrapped sweet gives a short playful twist.
Chef Hat|hop:0.75|*|*|A small proud lift keeps the hat folds connected.
Cherrys|swing:6|*|*|The fruit swings from its shared stem.
Cocktail|sway:4|*|*|A short clink-like tilt keeps stem, liquid, and straw joined.
Coffe To Go|hop:0.6|*|*|A light takeaway pickup without detaching the lid.
Coffee Cup|steam|0;1;2|0;1;2|Steam wisps lift in sequence over a stationary cup and saucer.
Cookie|nod:7|*|*|A short cookie roll preserves the bite and loose crumbs.
Donut|roll:12|*|*|A short intact donut roll with the icing attached.
Egg|sway:4|*|*|A shallow balancing motion about the egg base.
Fish|up-right:0.9|*|*|The complete fish swims along its drawn diagonal.
Food Delivery Truck|vehicle|4;5|5;6|A short food-delivery roll with rotating wheels.
Fork & Knife|cutlery|0,1;2,3|0;1|Each utensil acknowledges as a complete connected object.
Fork & Spoon|cutlery|0,1;2,3|0;1|A small paired utensil response preserves both handles.
Fork|nod:-5|*|*|A short eating gesture pivots at the handle.
Glass|sway:3|*|*|A restrained clink keeps the liquid inside the glass.
Grapes|swing:5|*|*|The bunch sways as one from its stem.
Hot Dog|squash:0.06|*|*|A soft serving response keeps bun and filling aligned.
Ice Cream|sway:4|*|*|A small balancing motion keeps the scoop on its cone.
Ice Cubes|hop:0.6|*|*|The complete ice pile gives one compact settling response.
Knife|nod:-4|*|*|A restrained cutting cue from the handle.
Lemon|roll:9|*|*|A short intact citrus roll.
Milk Carton|pour:-6|*|*|The carton tips briefly with its folded top connected.
Pizza Slice|nod:-6|*|*|A small pickup tilt preserves crust and toppings.
Serving Plate|up:0.8|1,2|*|The cloche lifts slightly above the still serving plate.
Soup|steam|2;3;4|0;1;2|Steam wisps rise over the stationary soup bowl.
Spoon|nod:5|*|*|A small scooping gesture from the handle.
Strawberry|sway:4|*|*|The berry sways with its leaves and seeds attached.
Sugar Cane|sway:3|*|*|The stalks flex together without opening their joints.
Tea Pot|pour:-8|*|*|A controlled pour keeps lid, handle, and spout joined.
Water Bottle|sway:3|*|*|A small pickup-like tilt preserves cap and label.
Watermelon Slice|nod:5|*|*|A shallow serving tilt keeps seeds within the rind.
Wine Glass|sway:4|*|*|A short clink preserves the liquid, stem, and base.
`,
Health: `
Bandage|pulse:0.055|1,2,3,4,5,6|*|The bandage acknowledges inside its fixed surround.
Bone|nod:4|*|*|A restrained intact inspection turn.
Brain|signal|2;3;4;5,6|0|A short thought response travels through the brain details.
Broke Bone|split-diagonal:0.45|1,2;0,3|1;0|The fracture opens slightly along the drawn bone axis.
Cancer Ribbon|breathe:0.035|*|*|A quiet supportive response preserves the ribbon overlap.
Cannabis|sway:4|*|*|The leaf sways as one from the stem base.
DNA|sway:5|*|*|A shallow helix sway keeps every rung attached.
Drop|down:0.9|*|*|A small droplet descent and clean return.
First Aid Bag|pulse:0.09|1,2|*|The joined cross acknowledges inside the stationary bag.
Flask|wave:0.5|2|*|The liquid line moves subtly inside the fixed flask.
Heartbeat|trace|0|2|The pulse trace resolves while the heart outline stays still.
Hospital Bed|pulse:0.07|8,9|*|The treatment detail acknowledges above a stable bed frame.
Hospital Building|pulse:0.09|3,4|0|The hospital cross responds above the stationary building.
Mecial Mask|breathe:0.035|*|*|A quiet breath keeps the mask and ear loops joined.
Medical Cross|pulse:0.06|*|*|A restrained care acknowledgement.
Medical File|pulse:0.1|0,1|*|The cross acknowledges within the stationary medical file.
Medical Folder|pulse:0.1|0,1|*|The cross acknowledges within the stationary folder.
Pill|nod:8|*|*|Both capsule halves roll together without opening their seam.
Radioactive|rotate:120|*|*|The trefoil turns one third, landing on its own symmetry.
Syringe|down-left:1|2,4|*|The plunger presses toward the needle while the barrel stays put. Filled: the fused silhouette makes a short cue along the needle axis.
Test Tube|nod:-5|*|*|A small mixing tilt preserves the tube and liquid line.
Thermometer|thermal|2|0|The mercury stem responds upward from its bulb.
Tooth|twinkle:0.055|*|*|A small clean-tooth glint preserves its silhouette.
Toothbrush|write:4|*|*|A short brushing stroke keeps the bristles attached.
Virus|rotate:45|*|*|The virus turns by one spike, landing on its own symmetry.
Wheelchair|vehicle|6;7|*@right:0.85|The chair rolls forward while both wheels turn in place. Filled: the fused silhouette rolls as one.
`,
'Real Estate': `
Bed|squash:0.035|4;5|*|The pillows settle gently over a stationary bed frame.
Chair|squash:0.025|1|*|The chair back gives a small settling response.
Church|shine|5|1|The central window lights within the stationary church.
Door|door|0,2|1|The complete door folds slightly about its left hinge.
Floor Lamp|shine|2|*|The shade gives one soft illumination response.
Home House|door|0|*|The doorway folds within the stationary house.
Hotel Building|signal|3;4;5;6|*|The hotel windows acknowledge in a short sequence.
House + Heart|heart|1|0|The heart beats inside the fixed house.
House + Key|needle:12|0,1,2,3|0|The key turns within its stationary house surround.
House + Location|hop:0.65|*|*|The merged house and pin lift coherently.
House + Search|search|0,1|0|The magnifier gives a small sweep inside the fixed house.
House + Star|twinkle:0.13|0|0|The star glints within the stationary house.
House Garage|garage|1,2,3|*|The joined garage panel compresses upward from its top edge.
Rent Sign|sign:5|*|*|The entire readable sign swings from its fixing.
School Building|flag|2|*|The school flag flexes above its stationary pole and building.
Skyscraper Modern|shine|4;5|*|A short window highlight keeps the building planted.
Smart Home|signal|0;1;2|*|Wireless waves travel out within the fixed house.
Sofa|squash:0.035|0|*|The seat cushion settles within the stationary sofa frame.
Sold Sign|sign:6|*|*|The complete sold sign swings with its letters attached.
Spade|nod:-5|*|*|A short digging cue preserves handle, shaft, and blade.
Table|squash:0.02|0|*|A very small tabletop settling response keeps legs planted.
Toilet|shine|5|0|The flush detail acknowledges within the stationary fixture.
Washing Machine|washer|4,5|0,1|The drum turns inside the stationary machine housing.
`,
Music: `
Backward|left:1.1|*|*|The complete playback symbol gives a short backward cue.
Disk|rotate:90|*|*|The complete record turns about its centered hub.
Equalizer|vertical-sliders|2;5;8|0;1;2|Faders travel vertically on their stationary rails.
Filter|sliders|0;2|0;1|The two filter knobs answer in opposite directions.
Forward|right:1.1|*|*|The complete playback symbol gives a short forward cue.
Media Library|right:0.6|0,1|0,1|The complete front media tile separates from the rear tile.
Music Note|sway:7|*|*|A short musical sway keeps stems, flags, and noteheads joined.
Mute 2|alert|1,2|1|Only the mute cross acknowledges beside the still speaker.
Mute|alert|2,3|1|The mute cross gives one brief response.
Notification Bell|bell|0,1;2|1;0|The shell swings first and its clapper follows from the crown.
Pause|bars:0.2|0;1|0;1|Both pause bars settle against their own baselines.
Play Next|right:0.9|1|0|The triangle approaches the stationary next-track stop.
Play|right:1|*|*|A short readable playback cue.
Playlist|rows|2,0;3,1;4,5|*|Each bullet stays with its own playlist row.
Queue|rows|0,1;2;3|*|The queued rows resolve in reading order.
Repeat|split-x|0,1;2,3|*@nod:15|Both arrowheads push along their track, top to the left and bottom to the right. Filled: the fused silhouette makes a short returning turn.
Shuffle|right:0.8|*|*|The full shuffle glyph gives one forward handoff cue.
Sound On|signal|1;2;3|1;2|The sound waves travel outward from the stationary speaker.
Sound|drum:0.055|*|*|The intact speaker gives a quiet audio acknowledgement.
Trumpet|sway:5|*|*|A short playing gesture preserves the tubing and valves.
Volume + 1|tap:0.12|2,3|1|The joined plus responds beside the stationary speaker.
Volume + 2|tap:0.1|1,2|1|The joined plus responds beside the stationary speaker.
Volume - 1|pulse:0.08|2|1|The minus gives a restrained volume-down response.
Volume - 2|pulse:0.08|1|1|The minus gives a restrained volume-down response.
Volume High 1|signal|2;3;4|1;2|Three sound stages answer from the speaker outward.
Volume High 2|signal|2;3;4|0;1;2|Three vertical sound bars answer from inside outward.
Volume High 3|signal|0;1;2|1;2;3|The vertical waves answer outside the still speaker.
Volume Medium 1|signal|2;3|1|Two compact sound stages answer outside the speaker.
Volume Medium 2|signal|0;1|0;1|The two vertical waves answer from inside outward.
Volume Medium 3|signal|0;1|0;1|Two vertical waves answer without moving the speaker.
Volume Minimal 1|signal|2|*|A single restrained sound response.
Volume Minimal 2|signal|0|0|The single sound bar responds beside the stationary speaker.
Volume Minimal 3|signal|0|0|The single sound bar responds beside the stationary speaker.
`,
Sport: `
Baseball|roll:15|*|*|The ball rolls with every seam and stitch attached.
Basketball|bounce:1.7|*|*|A compact basketball bounce with the seam geometry retained.
Boxing Bag|swing:7|2|*|The bag swings from its fixed suspension point.
Dumbbell|hop:1.2|*|*|A short controlled lift keeps every weight attached to the bar.
Football|roll:18|*|*|The complete ball rolls without separating its panels.
Goal|up-left:0.7|8|2|The ball travels toward the stationary goal mouth.
Golf Ball|nod:5|0,5,6,7|*|A small poised ball response above its stationary tee.
Golf Hole|left:0.8|4|*|The ball nudges toward the still hole and flag.
Race Flag|flag|1,2,3,4,5,6,7,8,9,10,11,12|*|The complete checked fabric flexes from its pole edge.
Stopwatch|clock|4,5|*|The timer hand advances within the stable watch face.
Table Tennis|nod:-7|0,1|0|The paddle swings as a complete object beside the ball.
Tennis Ball|roll:16|*|*|A short intact ball roll preserves its curved seams.
Trophy|twinkle:0.12|5|*|The award seal glints above the stable trophy base.
Whistle|signal|3;4;5|0;1;2|Three sound marks answer above the stationary whistle.
`,
Travel: `
Backpack|hop:0.7|*|*|A compact pickup keeps every strap and pocket attached.
Bike|vehicle|0;1|*|A short forward roll keeps the frame and both wheels connected.
Car|vehicle|2;3|*|A short road movement with both wheels turning in place.
Compass|needle:22|1|*|The compass needle searches inside the fixed ring.
Direction Sign|sway:4|2|*|The sign tips gently about its post attachment.
Fireplace|flicker:0.12|3|*|The flame stretches inside the stationary fireplace.
Flag|flag|0,2|1|The fabric flexes while its pole stays planted.
Flashlight|signal|3;4;5|0;2;3|Light rays respond beyond the still flashlight body.
GPS|hop:0.7|0,1,2|*|The complete position pin responds above the navigation device.
Gas Station|shine|3|1|The pump display acknowledges while its hose stays connected.
Globe|nod:8|*|*|A shallow world turn keeps all meridians aligned.
Hot-Air Balloon|float:1|*|*|Balloon, ropes, and basket drift together.
Hotel Keys|swing:7|*|*|The complete key tag swings from its ring.
Hotel Sign|sign:5|*|*|The entire readable sign swings from its top fixing.
Location Arrow|hop:1.1|*|*|The actual artwork is a location pin; it lifts vertically.
Location|hop:0.7|0,1|*|The position pin lifts above the stationary map.
Map|hop:0.6|7,8|*|The complete pin responds above the stationary folded map.
Palm|sway:4|1,2,3,4|*|The fronds sway from their crown; the trunk stays planted.
Plane|up-right:1.5|*|*|A compact flight cue along the aircraft diagonal.
Pool|wave:0.6|0;1|1;2|Water lines ripple beneath the stationary pool ladder.
Road|down:0.8|1;2;3|*|Lane markers advance inside the stationary road edges.
Sailboat|sway:4|*|*|Hull, mast, and sail rock together from the waterline.
Ship|sway:3|0,1,2|0,1|The complete ship rocks above a stationary wave.
Sunglasses|nod:-4|*|*|A compact try-on tilt keeps both lenses and arms joined.
Sunshade|sway:3|*|*|A shallow shade sway preserves its diagonal support.
Traffic Cone|sway:3|1,2,3|*|The cone flexes slightly above its stationary base line.
Train|right:1|1,2,3,4,5,6|1|The complete train advances above its stationary track.
Travel Bag|hop:0.75|*|*|A compact luggage pickup with straps and handle attached.
Triangle Sign|alert|0,1|*|The warning mark responds within a stationary triangle.
Truck|vehicle|4;5|5;6|The delivery body rolls with both wheels turning in place.
`,
Weather: `
Celsius|pulse:0.07|0,2|*|The temperature symbol acknowledges inside its fixed ring.
Cloud Flash|spark|1|0,1,2|The lightning flashes below the stationary cloud.
Cloud-Sun|twinkle:0.1|1,2,3,4|0,2,3,4|The joined sun and rays respond behind the still cloud.
Cloud|float:0.85|*|*|A slow shallow cloud drift and return.
Clouds|conversation|0;1|0;1|Two cloud layers drift in a compact stagger.
Crescent Moon|sway:5|*|*|The crescent rocks quietly about its lower edge.
Fahrenheit|pulse:0.07|0,2|*|The temperature symbol acknowledges inside its fixed ring.
Moon & Stars|twinkle:0.16|1;2;3|1;2;3|Stars glint in sequence beside the stationary crescent.
Moon|nod:5|*|*|A shallow lunar turn keeps all crater details attached.
Rain|rain|1;2;3;4|0;1;2;3|Drops descend in sequence below the stationary cloud.
Snowflake|rotate:60|*|*|A single symmetric step turns the complete snowflake.
Stars|twinkle:0.16|*|*|Stars glint in reading order around their own centers.
Sun|sun|1,2,3,4,5,6,7,8;0|0,1,2,3,4,6,7,8;5|Rays turn around a softly responding stationary core.
Sunrise-Sunset|up:0.9|0|3|The sun rises slightly among stationary horizon rays.
Thermometer|thermal|2|0|The mercury stem responds upward from its bulb.
Tornado|sway:5|*|*|A shallow funnel sway keeps the spiral coherent.
Umbrella|sway:4|*|*|Canopy, shaft, and hook rock as one connected umbrella.
Water|down:0.8|*|*|A compact droplet descent preserves its highlight.
Wave|wave:0.65|*|*|Water lines ripple in a short vertical sequence.
Windsock|flag|1,2,3|*|The joined fabric flexes at its fixed attachment to the pole.
`,
};
