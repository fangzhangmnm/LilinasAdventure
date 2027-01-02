// The project = everything a person makes here. This is also the file format (JSON), so it stands on its own:
// costumes are embedded as PNG and sounds as the audio file they came from, everything that is referred to has a GUID, and numbers are plain stage units.
// Everything named in the interfaces below is in the file. What is missing, or written in another way, is refused with a reason: nothing is filled in,
// converted, or read by the version it says it is. (Owner, 2026-12-27: not worth being backward compatible yet. scene.md, 30.)
//
// Who is in it: one app, at least one scene, and sprites, every one of them in a scene. All three are written as a sprite. A scene and the app have no picture
//   to speak of, and a parentId of null. The app has scripts, a name, sounds and variables, and no place: its x and y mean nothing. The order of the sprites,
//   back to front, is among those of a kind.
// Places: every scene has coordinates of its own. x and y of what is in it are places in that scene, and camera, on the scene, is the point of it in the
//   middle of the stage. The game begins with the first scene in the list. What is in a scene that is not on stage takes no part, and keeps its own onStage.
// instances, when present, lists persistent copies in birth order. Each has a unique actor, its prototype id, a scene parentId,
//   onStage, its pose and appearance, volume and an own map of saved members. Scripts, constants and media come from the prototype.
//   A temporary variable has temporary:true with the author's initial value. Its current value and the runtime birth number are omitted.
// savedWith is the version of the app that wrote the file. For people to read; nothing is ever decided by it.
//
// What blocks have besides what Blockly writes for any block:
//   debug_note: literal TEXT, including line breaks. A statement or loose note. Optional extraState: width, height (auto if omitted), in workspace units.
//   la_number: NUM may also be a fraction as it was typed, "7/7", or a complex number: "i", "-i", "2i", "1+2i". A la_text typed straight into data_setcell, a comparison, op_choose or an argument of a custom block is
//     the number when it reads as one, 50 or 7/7, and words otherwise. Handed over by any other block it is words. What is equal and what goes first: values.ts.
//   datetime_parts: reads INSTANT and ZONE once, gives numeric outputs year, month, day, hour, minute, second.
//   datetime_zone: the time zone name of the device running the project, read at run time.
//   datetime_now: Unix seconds. datetime_format and datetime_part: INSTANT in seconds, ZONE a time zone name
//     (la_zone has a ZONE field). PART is year, month, day, hour, minute or second. Display text is not a stored instant.
//   game_seed takes A. op_seed reports the next seed, or empty text when using the host stream.
//   op_sha256state observes a group (from 1) and a round (0 to 64) of the computation in op_sha256.
//   crypto_*: a statement with one output (outputs.ts); what comes after it waits until it is there. FN chooses a hash or key purpose. A is text, KEY an SPKI public key, SIGNATURE a PSS signature.
//     Binary fields use Base64. No private keys are stored in the project.
//   ml_train takes RATE and LOSS; its output "loss" is what LOSS was before the step. op_weight marks a CELL in that expression. op_gradient takes LOSS and CELL.
//   op_format: field TEMPLATE; its inputs are SLOT_ and a name from the text.
//   op_fn1, op_fn2, op_fn3: field FN, the name of a function in calc.ts.
//   op_curve: field FN, the name of a curve in calc.ts, and an input for each of the names that curve has there. The inputs go by those names, not by their order.
//   op_timed: the same with a name in timed.ts. What it gives depends on what was in its inputs before; that is remembered while the project runs and is not in the file.
//     An input for a condition that there is nothing in is no.
//   op_sum, op_product: field INDEX, the name of what counts, which may be empty: then extraState has a number as well, a whole one from 1, and it is shown as an animal, the one that is in that place now,
//     by dummy-looks.ts; with a name there is no number. op_index is what counts in use. All three have extraState { index: id }; an op_index means the
//     innermost sum or product around it with the same id, or a line of an op_subs with that id.
//   op_subs: input BODY, and its value is that of the block. extraState { where: ids } for its "where x = …", in order, none without it; for each of them the
//     field NAME_ and its id, the name, and the input WHERE_ and its id, the value. Each is worked out once, from the top, before BODY; one can use those above it.
//   Arithmetic that the basic language and the sciences both have (OF_BOTH): extraState { science: true } on the one of the sciences. They do the same.
//     How the blocks of the sciences are written, in words or as in a textbook, is no part of the file: view.ts.
//   op_integral (inputs FROM, TO, EACH), op_derivative (AT, EACH), op_solve (AT, where it begins to look; EACH, what is to be 0): INDEX and extraState as on a sum.
//     EACH may be complex or have axes, each number in it is worked out by itself. FROM and TO are one number, real or complex; AT is anything. A slope by something with axes has
//     the axes of EACH first and then those of AT: the gradient, the Jacobian. A root has as many unknowns as there are numbers in AT, and as many have to be in EACH. op_linearsolve of a matrix that is not square is the x that comes nearest, and the shortest of several.
//   op_quotient, op_percent, op_roundto, op_dms, op_todms, op_bitnot, op_gradians: inputs A, B, C, as many as it takes; what they do is in calc.ts.
//   op_tobase, op_bits, op_fromradians, op_polar, op_factorial, op_choosing, op_normal, op_physical, op_unit: the same, with a field FN, a name in calc.ts;
//     those of op_physical and op_unit are in quantities.ts. op_frombase: field FN, "2", "8" or "16", and input A, text.
//   Keywords: inputs with a default, listed in keywords.ts, which is what one is that is not in the file. For a choice the shadow is a key_ and the name of it, field PICK, one of the words; a text that is one of them does as well,
//     and any other is said and gives no result. What is called a keyword below is one of these.
//   op_remap: field FN, "remap" or "clamped"; the number A, from the range B to C to the range D to E.
//   op_ease: fields FN, a shape, and WAY, "in", "out" or "inout", both in graphics.ts; input A, how much of the way, 0 to 1.
//   op_noise: inputs A (x), B (y), C (layers, a whole number from 1 to 64), D (the Hurst exponent). The same in gives the same out, in every project.
//   op_noise1, op_noise3, op_noise4: the same with x only, with z, with z and w; the layers and the exponent are the last two.
//   math_table: a statement, inputs FROM, TO, STEP and EACH, INDEX and extraState as on a sum, and outputs besides. EACH is worked out at FROM and every STEP on, TO with it when it is met, and is one number
//     or a vector, always as long. Outputs "x", what it went through, "y", what came of it, and "table", both side by side, a row for each.
//   op_sequence: inputs FIRST, EACH, COUNT. extraState { axes: [id, id] }, as on an op_tabulate with their names in NAME_ and the id: in EACH the first is the one before, the second the number of the one that is
//     worked out, 2 to COUNT. FIRST may have axes, EACH is always as large. The value is all of them along a new first axis.
//   math_quadratic (inputs A, B, C), math_cubic (A to D): statements, the highest power first; keyword ROOTS. "real": each real root once, from the smallest, and the outputs that are left over are NaN. "complex": all
//     of them, one as often as it is there. Outputs "x1", "x2", "x3". op_polyroots: input A, a vector or a list, keyword COEFFICIENTS: whether the highest power is first ("falling") or last, and ORDER as on op_eigenvalues; all the roots as a vector.
//   op_complexpolar: A, the modulus, and B, the angle, in what the keyword ANGLE says. op_complexharmonic: as op_realharmonic, keywords too. op_spinharmonic: the same with a spin weight, inputs A (s), B (l), C (m), D (θ), E (φ); keyword EDTH, "minus" or "plus", the sign in front of ð.
//   math_summary: a statement, input A, numbers in any shape or a list; keyword DIVISOR, "n" or "less", one less; outputs "mean", "std", "count", "sum", "max", "min".
//   math_fit: a statement, inputs X and Y, as many numbers in each; field MODEL, a name in statistics.ts; keywords AT and WAY, "logs" or "direct", see there. Outputs "a", "b", "c", 0 but for a quadratic, "r2", and "estimate", y at AT.
//   text_split: TEXT where BY is, as a list of words; every letter when BY is empty. text_joinlist: LIST, all in it as one text with BY between.
//   op_realharmonic: inputs A (l), B (m), C (θ), D (φ); keywords ANGLE, "radians" or "degrees", NORM, "one", "fourPi" or "racah", and PHASE, "plain" or "signed", with (-1)^m; what they mean is in numeric.ts.
//   op_gate: field GATE, "xor", "nand", "nor" or "xnor". op_length, op_part (field SIDE, "first" or "last"; B, how many), op_substring (from B to C, both
//     included): of the text A, counted in code points, the first being 1.
//   op_has (field HOW, "in", "start" or "end"), op_find, op_count, op_replace: looks for the text B in the text A, capitals as they are; op_find gives the place of
//     the first letter of it, from 1, or 0; op_replace puts C in all those places. op_recase: field HOW, "upper", "lower" or "strip", which takes the spaces off both ends.
//   op_randomint: a whole number from A to B, both included; both have to be whole. op_randomreal: anything from A to B.
//   op_table: numbers in places. extraState { shape }: how long each axis is, 1 to 8 of them, the last two being rows and columns; [n] is a vector. All places together are 2^24 at most. Its inputs are
//     C and the indices of the place, from 0: C0_1 is in the first row, second column. Each holds what gives one number, complex or not. A place without an input is what the input FILL gives,
//     worked out once, and 0 without that. Whether it is folded, shown as numbers or as a picture, and which part of it can be seen, is not in the file.
//   op_filled, op_tabulate, op_randomtable: tables that are worked out. extraState { axes: ids }, 1 to 8, in order; the input SIZE_ and the id is how long that axis is.
//     op_filled: input VALUE, worked out once and then in every place. op_tabulate: input EACH, worked out for every place; for each axis the field NAME_ and its id is the name of the index
//     along it, counted from 0, and an op_index with that id is where it stands. op_randomtable: a number of its own for every place; field FN, "rand", from 0 to below 1, or "randn", normal, mean 0, spread 1.
//   op_at, op_with: extraState { indices: n }, 1 to 8. Input A is a table, I0, I1, … an index for each of its axes, whole and from 0. op_at is the number in that place. op_with is a new table,
//     the same but for that place, where VALUE is; A stays as it was. An index that is not there has no result: nothing is rounded, and nothing goes round to the other end.
//   op_matmul, op_dot, op_cross, op_cross2: inputs A and B. The product of matrices; of vectors, with the conjugate of A on the left; the vector product in three dimensions, and in two,
//     which is one number. op_dot: keyword LEFT, "conjugate" or "plain", which is without that. op_multiply is element by element. What each of them does is in tensor/, and which other blocks take many numbers in many.ts.
//   op_kron, op_outer: inputs A and B. Every number of A times every number of B: as one matrix (of two vectors, one vector), or with the axes of A and then those of B. op_outer: keyword RIGHT, "plain", or "conjugate": times the conjugate of those of B.
//   op_transpose, op_adjoint, op_inverse, op_expm, op_det, op_trace: input A, whose last two axes are the matrix. op_adjoint is conjugated as well; op_expm is 1 + A + AA/2 + …. op_norm, op_normalize:
//     input A: the length of all that is in it, and A over that. op_linearsolve: inputs A and B: the X for which A X is B, B being a vector or a matrix. Where the determinant is 0 there is no result.
//   op_eigenvalues, op_eigenvectors, op_singularvalues, op_leftsingular, op_rightsingular: input A, whose last two axes are the matrix. Vectors are columns 1 long. The largest number in each is real and
//     above 0; in a right singular one the phase is what goes with that in the left one. A is left times the diagonal of the singular values times the adjoint of right.
//     Of eigenvalues keyword ORDER: "ascending" or "descending" by the real part and then the imaginary one, or "magnitude", the furthest from 0 first. op_eigenvectors: keyword SCALE, "unit", or "largest":
//     the largest number in each is 1, and not its length. Of singular ones keyword SORT, "descending" or "ascending". op_diagonal: input A, a vector, which becomes the diagonal of a matrix.
//   op_real, op_imag, op_modulus, op_angle, op_conj: input A, of each number by itself. op_angle: keyword RANGE, "radians", from -π to π, "radians0", from 0 to 2π, "degrees", from -180 to 180, or "degrees0", from 0 to 360.
//   op_reshape: extraState { axes: ids } and the inputs SIZE_ and the id, as for op_filled; input A: the same numbers in a table of that size, and there have to be as many. Keyword FILL: in which order
//     they are taken and put down, "rows", the last axis fastest, or "columns", the first one fastest.
//   op_power, op_powereach: input A to the power of B. op_power of a square matrix is that of the matrix, as ^ in Julia: 2 is A times A, 0 the identity, -1 the inverse, 0.5 the square root; a number to the
//     power of a matrix is exp(ln of it times the matrix). op_powereach is that of each number by itself, as .^. Of two single numbers they are the same.
//   op_matrixfn: input A, a square matrix, and field FN, "sqrtm", "logm", "sinm", "cosm", "tanm", "sinhm", "coshm" or "tanhm", the function of the matrix as a whole; op_fn1, op_sqrt and all others in calc.ts are
//     of each number by itself. op_sum and op_product add tables place by place, and multiply them as matrices, the first on the left.
//   op_approx: inputs A and B; which are close enough is in numeric.ts.
//   looks_sayuntilclick: until a press on what is said; in the box or on the page, until a press anywhere on the stage. looks_think, looks_thinkfor, looks_thinkuntilclick: the inputs
//     of looks_say, looks_sayfor and looks_sayuntilclick; it is shown as a thought.
//   looks_speechway: field WAY, where this one says and thinks things from now on: "bubble", "box" at the bottom of the screen, or "page", which covers the screen and where lines
//     stay until looks_newpage. looks_portrait: field COSTUME, the id of a costume, shown next to what is said, or "_none_". looks_speechcolour: fields WHAT, "ink" or "paper", and
//     COLOUR, "#rrggbb". All of it is as at first again when everything stops: a bubble, no portrait, dark on white.
//   looks_ask: input TEXT, a question to the player, where this one says things; the output "answer" is what was typed, a number when it is one. looks_choose: input TEXT; extraState { cases: ids, outs }, and for
//     each case CASE_ and its id, what it says, and DO_ and its id, the blocks that run when it is picked; the output "choice" is what was in CASE_. All of them are worked out when it is asked. Without cases nothing is
//     asked. The script waits. One question is asked at a time; those of others wait for that.
//   looks_changelook, looks_setlook: field LOOK, "ghost" (0 to 100, how see-through), "brightness" (-100 to 200, all white), "saturation" (-100 to 100), "hue" (degrees),
//     "stretch" (-100 to 100: 2^(it / 100) times as high and as many times less wide, its lower edge stays),
//     "pixelate", "mosaic" (0 or more), "whirl" (degrees) or "fisheye" (-100 or more), and input VALUE; what they do is in looks.ts. looks_clearlooks: all of them 0.
//     looks_emphasize: field HOW, "flash", "shake", "pop" or "hop", and input SECS; the script does not wait for it.
//     In the scripts of a scene it is one of the whole picture. Nothing of this changes where one is or what it touches.
//   picture_oftable: input TABLE, rows x columns, or rows x columns x 3 or 4, which is red, green, blue and how opaque, 0 to 1 each. Keywords COLOURS, "phase" or "gray";
//     DECADES, how many powers of ten it spans on a logarithmic scale, 0 for a linear one; MOST, the number with the full colour, the largest there is with nothing in it. The value is a picture in which a place is a pixel.
//     Keyword GRAIN, how it is when it is large: "pixelated", with hard edges, or "smooth". What it is written as goes by that, PNG or WebP, unless it is said:
//     picture_aspng: input PICTURE; the value is the same picture, to be written as PNG. picture_aslossy: input PICTURE, keyword QUALITY, 0 to 100, field FORMAT, "webp" or "jpeg".
//     picture_pixels: input PICTURE, field AS, "colour", rows x columns x 4, or "gray", rows x columns, 0 to 1. picture_size: input PICTURE, field SIDE, "width" or "height", in pixels.
//     looks_costumepicture: field COSTUME, the id of a costume; the value is that as a picture. looks_wear: input PICTURE. It is worn instead of the costume until another one is put on or
//     everything stops, and that it is worn is not in the file. What the colours are is in table-picture.ts.
//   ai_use: field WHAT, "answer" or "draw", and the inputs ADDRESS, where an OpenAI-compatible service is, up to what its own paths begin after, "https://api.openai.com/v1", and MODEL: that is the one this sprite
//     asks from now on, for that. As at first again, none, when everything stops. A key is not in the file: that there is a place for it on the block says nothing about it. ai_ask: input TEXT and keyword PICTURE, which may
//     stay empty; output "answer", text. ai_draw: input TEXT; output "picture". The script waits for them; when nothing comes of it the output is empty text, or not a number, and that is said.
//   motion_goeswith: field WITH, "scene" or "screen": what x and y are a place in from now on. It stays where it is seen; the numbers change. Kept like the pose: the sprite has
//     "goesWith": "screen" in the file then. Those that go with the screen are in front of all that do not, and touch what they are seen on.
//   motion_distance: field TARGET as in motion_pointtowards; from the middle of the one to the middle of the other. motion_distancexy: to the place X, Y in the scene.
//     Both: field READ, "distance", "direction", the one it would have if it pointed there, or "dx" or "dy", how much further that is in x or y; without the field, the distance.
//     sensing_offset and sensing_offsetxy: the same as a statement, worked out once, with outputs of these four names.
//   sound_playloop: sound_play, over and over; when it loops already it goes on. sound_playpitch: input PITCH, tenths of a semitone, on top of the sprite's own, for this time only;
//     each pitch is heard by itself. sound_playnote: the same with an input NOTE, 24 to 96, semitones as MIDI counts them: at 60, middle C, the sound is heard as it was made. la_note:
//     field NOTE, one of those as text. sound_rumble: inputs STRENGTH, 0 to 100, and SECS, at most 5.
//   A loop, which is control_forever, control_repeat, control_while, control_dountil, control_for and control_foreach: field PACE says what a round takes. "none": nothing, all rounds are in the same frame unless something inside
//     waits. "frame": one frame; "frames": as many as the input EVERY says, at least one. "beat": there is a line every beat, and with "beats" every so many as EVERY says, counted from the start of the game; the first round waits for one, and each of the
//     others for the next that comes after its last one began. What is waited for inside a round is a part of what it takes. With the others there is no EVERY.
//   control_for: goes through numbers, along one axis or several. extraState { axes: ids }, 1 to 8, in order, the last one fastest; for each of them the field NAME_ and its id is the name of what counts there,
//     and the inputs FROM_, TO_ and STEP_ and its id say from where, to where, that one included when it is come upon, and by how much, which may be less than 0. An op_index with that id, in what is in DO or in
//     what an axis further down has, is where it stands. They are worked out when that axis begins: again for every number of the axes above it. A step of 0 has no rounds, nor has an end that lies the other way.
//   control_foreach: goes through the list in LIST, from the first to the last; field INDEX, what the one it is at is called, and extraState { index: id }; an op_index with that id, in what is in DO, is that one. The list is
//     taken as it is when the loop begins: what is put into the variable it came from, or taken out, meanwhile is there the next time.
//   control_break: the innermost loop it stands in is over, whatever its rounds take. Not in a loop, a custom block being a script of its own, it does nothing.
//   Beats: beatsPerMinute in the project is how many there are in a minute, 20 to 500. control_settempo: input TEMPO, the same from now on until everything stops; only the director has it, for anyone else it does nothing.
//     control_tempo says it, control_beat how many beats have begun. control_waitbeats: input BEATS. control_waitframes: input FRAMES. Nothing but these, and what says so in words, takes any time.
//   looks_costumeby: input COSTUME, the name of one of its own costumes, or else its number,
//     round and round. sound_stop: input SOUND, as in sound_play; what this sprite or a clone of it is playing of that sound.
//   motion_pointxy, sensing_touchingxy: inputs X and Y, a place in the scene. camera_gototarget: field TARGET, the id of a sprite.
//   camera_changelook, camera_setlook, camera_clearlooks: as looks_changelook and so on, of the whole picture: full-screen post-processing of all that is in the scene of whoever runs it, also
//     of what goes with the screen, not of what is said. It is one with the look of the scene itself. Gone when everything stops. Not to be seen in the editor.
//   camera_setzoom, camera_changezoom, camera_setangle, camera_changeangle: input VALUE. The camera of a scene in the file: x, y, zoom in percent, 200 shows everything twice as big, and
//     angle, degrees that it is turned clockwise, so that what it sees turns the other way, around the middle of the screen. What goes with the screen, and what is said, does not.
//   event_clickbutton: a hat; field BUTTON, "left", "middle" or "right". A finger is "left".
//   event_pad, sensing_pad, sensing_axis: fields BUTTON (or "any") and AXIS, names in pad.ts.
//   microbit_*: a micro:bit that runs the program of Scratch, or the one in assets/microbit. microbit_whenbutton (a hat), microbit_button: field BUTTON, "A", "B" or "any". microbit_whengesture, a hat: GESTURE, "moved", "shaken" or "jumped".
//     microbit_whentilted, a hat, and microbit_tilted: DIRECTION, "front", "back", "left", "right" or "any": by 15 degrees or more. microbit_tilt: one of the first four; in degrees, below 0 the other way.
//     microbit_whenpin, a hat: PIN, "0", "1" or "2": joined to GND. microbit_show: input LEDS, text: 5 x 5 lights from the upper left, row by row, 0 off and 1 on; la_leds: field LEDS, one of those.
//     microbit_text: input TEXT, at most 19 letters, digits and signs of ASCII; the script waits until they have gone by. microbit_clear.
//     These only with the one in assets/microbit, on a micro:bit V2. microbit_whensound, a hat: LOUDNESS, "loud" or "quiet". microbit_loudness: 0 to 255. microbit_playsound, and microbit_playsounduntildone, which waits: EFFECT, "giggle", "happy", "hello",
//     "mysterious", "sad", "slide", "soaring", "spring", "twinkle" or "yawn". microbit_playtone: inputs NOTE, as in MIDI, and SECS; waits. microbit_stopsounds. It has one sound at a time. Which micro:bit it is, is not in the file.
//   procedures_definition: the first implementation carries { id, parts, outputs? }, the others { id }. On read all refer to the same declaration.
//   procedures_receive: same sharing of typed inputs and named outputs. The stack below this hat implements the command on this sprite.
//   procedures_tell and procedures_can: { procedure: command id }, input WHO takes one actor. Only tell has ARG_ inputs and a site for its outputs.
//     Tell may also have condition: "is" (field TARGET names a sprite definition) or "try" (can receive this command).
//     With a condition, otherwise: true opens statement ELSE for a miss. Errors never take this branch.
//   parts are { text } or { param: id, name, kind, default? }. kind is value, number, text, boolean, actor, list or dict. Outputs are typed out parameters,
//   never value, never with defaults. procedures_return uses { procedure: id } and ARG_ + output id. default: nonempty text or true or false; only where there is one,
//     and what the parameter is when the call has no input for it. In a call the shadow for it is a la_text, or a la_truth: field IS, "true" or "false".
//   procedures_call, procedures_tailcall: extraState { procedure: id of the definition } and one input per parameter, ARG_ and its id. A call whose definition
//     is not in the same sprite does nothing. A tail call has nothing under it: the custom block runs in the place of the one it stands in, or of the script.
//     A call with outputs saves its site (the block id if omitted). Each op_index reading it uses callOutputId(site, field id). Only the wire is saved.
//   procedures_action: extraState { procedure: id of the definition }: binds the custom block to the instance evaluating it. procedures_callaction: extraState { gives }, a whole number from 0, and inputs
//     ACTION and WITH_1 to WITH_gives: calls what is in ACTION with those, in the order of the parameters. Nothing is called unless there are as many of them as there are parameters.
//   procedures_do: extraState { parts }, there may be none; the blocks are in its input DO, and ARG_ and the id of a parameter is what that parameter is in there.
//   argument_reporter_string_number, argument_reporter_boolean: extraState { param: id }.
//   control_while, control_dountil: inputs COND and DO. The first asks before every round and goes on at yes; the second does DO once, then asks after every round and stops at yes.
//   control_stop with WHAT "all" is not offered. control_stopscripts: WHO "self" or "tree" (a scene or director includes its children).
//   control_stopwatch: optional Boolean RESET. Each instance and block counts game seconds from first read or reset.
//   motion_gototarget "_random_" and sensing_touching "_edge_" use the game camera, or screen coordinates for a HUD.
//   dict_empty, dict_set (CELL, KEY, VALUE), dict_delete (CELL, KEY), dict_length (DICT), dict_item (DICT, KEY).
//   A typed KEY stays text. A plugged-in number stays a number. No container can be a key or an item.
//   control_ifkey uses DICT and KEY, control_ifrole uses WHO and the sprite definition id TARGET. Both bind a hit like control_ifitem.
//   list_position, control_ifposition: first zero-based position of VALUE in LIST. The latter binds that number like control_ifitem.
//   control_ifitem: LIST and INDEX as in list_item. A hit binds extraState.index to the item for DO only. If extraState.default is true,
//     ELSE runs on a missing position. Bad inputs run neither arm. A failed direct read skips its consuming statement.
//   control_if, control_switch: extraState { cases: ids, default: true }; what is not there is none of them, and without either there is no extraState. An if has the inputs COND and DO, a switch
//     VALUE; for each case CASE_ and its id, a condition or what the value is compared with, and DO_ and its id, the blocks; ELSE, with a default only. The first that holds, from the
//     top, runs and no other; when none does, ELSE. Conditions after that one are not worked out. VALUE is worked out once, and compared as op_equals does; a la_text typed
//     straight into it or into a case is read as in a comparison.
//   event_waitreceived, control_interruptible: field MESSAGE, the id of a message. The latter gives up what is in its input DO when that message is sent.
//   messages[].params use {param, name, kind} with globally unique ids. Sends take ARG_<param> inputs.
//   event_received supplies op_index with index "message/" + param only below that hat.
//   event_broadcastself: the input MESSAGE of event_broadcast; only the sprite or clone that sends it hears it.
//   control_clone, control_clonerelative, control_cloneabsolute: field TARGET, the id of a sprite, or "_self_". The new one is born in the scene of whoever runs
//     the block: where that one is, that far from it (inputs X and Y, along the axes of the scene, whichever way it faces), or at X and Y of the scene.
//     LIFE is scene (removed on leaving) or keep (saved for the next visit). actor_clones asks for TARGET's currently present copies.
//     Members are copied from TARGET. GIVE_<id> supplies an argument of an event_onstage hat. The caller evaluates each once before
//     spawning. Missing arguments and blank la_birthvalue shadows give 0. Output "actor" names the new one, or NaN if none was made.
//     A hat declares extraState.birth (ordered ids) and fields BIRTH_<id> (labels). Only its own stack can read them with op_index.
//   actor_x, actor_y, actor_direction, actor_size, actor_costumenumber and actor_costumename read WHO in its own coordinates.
//   Costume numbers start at 1. looks_costumename reads the same name on the executing sprite.
//   actor_isclone: true if the one running this script was spawned, including by another clone.
//   event_onstage: a hat. Runs when the one it belongs to comes on stage: with its scene, called on by a block or by hand (again as well, it then begins again),
//     or just made by one of the three above.
//   control_iftouch uses the same categories and TARGET. Its extraState.index is bound to the first hit only inside DO.
//   sensing_touchingcategory: fields MINE and THEIRS, the id of a collision category, or "any".
//   sensing_raycast: a statement: a straight line from the middle of whoever asks, inputs DIRECTION (degrees, as directions are) and LENGTH; the asker is not in its own way, clones
//     of it are. Field TARGET, the id of a sprite, it or any clone of it, or "any"; field THEIRS, the id of a collision category, or "any". What is hidden is not in the way.
//     It is cast once and gives five outputs including "actor" (NaN on a miss), "hit", whether there is one, "distance" to the first, and "x" and "y" of where the line meets it; with none, of the end of the line.
//     sensing_ray: the same line as a value, cast whenever it is asked for; field MET, which of the five it is.
//   math_topolar: a statement, inputs A, x, and B, y; keyword RANGE as in op_angle; outputs "r" and "theta". math_frompolar: inputs A, r, and B, the angle; keyword ANGLE, "radians" or "degrees"; outputs "x" and "y".
//   linear_unit: a statement, input A; outputs "unit" and "length", what op_normalize and op_norm have.
//   system_*: a statement, a system that goes on by itself (SYSTEMS in timed.ts), a step each time a script comes to it, one at most in a frame; its inputs go by the names they have there. system_lockin: keyword RANGE as in op_angle, for the phase.
//   linear_svd, linear_eigen: a statement, input A, whose last two axes are the matrix, worked out once. linear_svd: keyword SORT; outputs "u", "s" and "vh", what op_leftsingular and op_singularvalues have, and the adjoint of
//     what op_rightsingular has: A is u times the diagonal of s times vh. linear_eigen: keywords ORDER and SCALE; outputs "values" and "vectors", as op_eigenvalues and op_eigenvectors, both in that one order.
//   A block with outputs, which are listed in outputs.ts: extraState { outs: { name: id } }, an id for each of them that is shown, one at least. An op_index with one of these ids is what came out there when the block last ran, in the same run of
//     the same script or custom block. It is known from the next block on, down to the end of the stack the block stands in, with all that is in these blocks: a round of a loop begins without what the round before
//     had, and so does each branch. Anywhere else, or as long as that block has not run, it is 0, and that is said.
//   scene_enter, scene_leave, scene_switch: field TARGET, the id of a sprite or scene; in the first two also "_self_", whoever runs it, and "_scene_", the scene
//     that one is in; in the last one only a scene, or "-", none. It has that scene played instead of whichever is.
//   data_get: field VAR { id }, a shared variable that is imported or one of the sprite's own. Where a value goes it is what that variable is.
//   data_constant: field VAR { id }, one of the sprite's own constants. Where a value goes it is that number. It says which one, but not to a block that changes
//     something: nothing in a script changes a constant.
//   data_setcell, data_changecell, data_showcell, data_hidecell: make the variable that the block in their input CELL names VALUE, or that much more, or show or
//     hide its readout. Only a data_get can be in CELL, as a block and not as a shadow; it is not asked for a value. With nothing in there they do nothing.
//   list_contains: does LIST have an item equal to VALUE? The same literal and equality rules as =.
//   list_insert: insert VALUE before INDEX in CELL. Positions 0 through the current length are valid, inclusive.
//   list_empty: a list with nothing in it. list_add: VALUE goes to the end of the list in the variable in CELL. list_replace, list_delete: the one at INDEX in there is VALUE from now on, or is taken out, and those after
//     it move up. CELL is as in data_setcell, and VALUE too. When that variable has no list in it they do nothing. list_item: the one at INDEX of the list in LIST; list_length: how many there are in LIST. The first one is at 0;
//     an INDEX that is not a whole number, or that there is nothing at, has no result and does nothing. A list does not go into a list.
//   list_removecurrent: ITEM is the op_index of a surrounding control_foreach. When LIST directly names a writable cell, remove this occurrence
//     from that cell. The link is saved like any use of the loop variable. There are no occurrence ids in the list value.
//   data_board: a board that some of the variables of the sprite whose scripts it stands in are kept on. Every variable that belongs to one sprite is on exactly
//     one board, in the scripts of that sprite. data_constantboard is the same for its constants, and neither has any of the other on it. field TITLE: what the group is called, which may be nothing, and may be what another
//     board is called. extraState { cells: [ids of variables] }, in the order they stand on it; without extraState it is empty. It has no inputs.
//   data_importboard: the same for shared variables: those on it are imported by the scripts it stands in. That is said here and nowhere else, whether any block uses
//     them or not: blocks of these scripts name no shared variable that is not imported, and one that is imported and not used is in order. A shared variable is on
//     at most one such board of the same scripts, and on those of any number of sprites; it is the same one, with one value, for all of them.
// Only for reading; what runs is the same with and without:
//   signal_scope: stands by itself, and what is in it is only worked out to be looked at. What is drawn is in the inputs CH_1 to CH_6, each a line of its own.
//     extraState { plot, number, width, height, advanced }: plot is the id its buttons know it by, number the animal it is shown with, a whole one from 1, as on a sum without a name; width and height of the screen, above 0, in units of the workspace; not there: the usual ones.
//     Fields: VIEW, "time", "steps" (what is in the input STEP goes to the right; all steps are on the screen, and a smaller one begins anew), "xy" (the first that has something in it to the right, the others up), "spectrum" or "plot" (nothing is
//     drawn by the clock, but one row each time its button "step" is pressed or a script comes to a plot_step; what is in STEP goes to the right, with nothing in there the how-manieth row it is, from 0); SECONDS, how much is on the screen, 0.1 to 60; RANGE, "auto" or "fixed", then from LOW
//     to HIGH; TRIGGER, "none", "rise" or "fall", of the first channel through LEVEL; READ, what is said of each: "now", "min", "max", "mean", "span" or "hz".
//     advanced: true: the block shows all of these fields. Without it they are not seen, and mean the same. What it has drawn is not in the file.
//   plot_step, plot_clear: statements, the buttons of a signal_scope put into a script. extraState { plot }: the id of the scope, among the same scripts; with none there they do nothing, and say so.
//     plot_step has inputs as the scope has them, STEP and CH_1 to CH_6, asked once each when the script comes to it. Each sprite and clone draws on a scope of its own. Nothing in the project goes by what was drawn.
//   width: a number above 0 in the extraState of a board, of any of the three kinds: at least this wide, in units of the workspace. Not there: as wide as what is on it.
//   sameLine: true in the extraState of a statement block: it stands to the right of the one before it, or, when all that are in a mouth have it, of the head.
//     On the first block of a stack, on a block with a mouth and right after one, it means nothing.
//   breaks: [names of inputs] in the extraState of a block with several parameters: each of these starts a new line of the block. The name of an input that is
//     not there, or has no words in front of it, means nothing. A block that has any, or with such a value in it, has a line of the script to itself.
//   alias: text in the extraState of a hat, but for the definition of a custom block: what the script is for, in the words of whoever made it.
// The value of a variable is a number, text, true or false; { number: "NaN" }, "Infinity" or "-Infinity"; or { shape, re, im }: many numbers, with how long each axis is and the numbers one
//   after the other, the last axis fastest. im is there when it is complex, and is as long as re. A complex number has the shape []. Numbers in there that JSON has no way to write are
//   written as those are.
//   Or { actor }: a sprite, a scene or the app that is in this file, by its id. Or { actor, of }: a persistent copy. Or { lost, of }: a temporary or deleted actor. `lost` is an id
//   of it alone, so that two of them are told apart, and `of` the id of the sprite it was cloned from. Nothing can be read of it.
//   Or { action, receiver }: the id of a custom block and a reference as above to the instance that will execute it.
//   Or { image, pixelated, unitsPerPixel }: a picture, as they are of a costume, but never an SVG.
//   Or { dict: [[key, value], ...] }: text, finite number or actor keys, single values. No nested containers.
//   Or { list }: one after the other, any of the above, but no list.
// created 2026-12-25 by Claude Code
import { isTempo } from "./beat.ts";
import { hashes, purposes } from "./information.ts";
import { calcOf, fnOf, inputsOf, runOf } from "./calc.ts";
import { type Camera, type CollisionShape, type Point, type RotationStyle, type Size, USUAL_STAGE, isConvex } from "./geometry.ts";
import { type Holds, isHolds } from "./holds.ts";
import { newId } from "./ids.ts";
import { keywordOf, wrongPick } from "./keywords.ts";
import { CHOOSE, CUBIC, FIT, FROM_POLAR, FUNCTION_TABLE, OFFSET, OFFSET_XY, QUADRATIC, RAYCAST, SEVERAL, SPAWNS, SUMMARY, SVD, TO_POLAR, outsOf, wrongOuts } from "./outputs.ts";
import { MODELS } from "./statistics.ts";
import { RECEIVE, TELL, type Param, isParam, readParts, type Procedure, checkProcedures, isDeclaration, readProcedure } from "./procedures.ts";
import { isButton, plotOf, wrongButton } from "./plot.ts";
import { T } from "./strings.ts";
import { readTemplate } from "./template.ts";
import { CHANNEL, CHANNELS, LEAST_SECONDS, MOST_SECONDS, STEP } from "./scope.ts";
import { isSvg, readSvg } from "./svg.ts";
import { TIMED_BLOCK, parametersOf } from "./timed.ts";
import { type Complex, type Tensor, flat, fromFlat, fromParts, isComplex, shapeOf } from "./tensor/index.ts";
import { type Pair, isKey as isDictKey, position } from "./dictionary.ts";
import { type Actor, type ItemValue, type PictureValue, type Value, actorIn, classify, mapIn, readFraction, visitIn } from "./values.ts";
import { APP_VERSION } from "./version.ts";

export const FORMAT = "lilinas-adventure-project";
/** Format version, separate from the app version. A file with a newer major is refused. */
export const FORMAT_VERSION = "1.103.0";

/** All read the same WHO socket and can be swapped without losing the target. */
export const ACTOR_READS = ["actor_x", "actor_y", "actor_direction", "actor_size", "actor_costumenumber", "actor_costumename"] as const;

/** The names of the inputs of a case are these and its id. */
export const IF_ITEM = "control_ifitem", IF_POSITION = "control_ifposition", IF_KEY = "control_ifkey", IF_ROLE = "control_ifrole";
export const IF_TOUCH = "control_iftouch";
export const BINDINGS = [IF_TOUCH, IF_ITEM, IF_POSITION, IF_KEY, IF_ROLE] as const;
export const bindingKind = (type: string) => type === IF_ROLE || type === IF_TOUCH ? "actor" : type === IF_POSITION ? "number" : "value";
export const isBinding = (type: string): boolean => BINDINGS.some((t) => t === type);
export const IF = "control_if", SWITCH = "control_switch", CASE = "CASE_", CASE_DO = "DO_", ELSE = "ELSE";
export interface Branches { cases?: string[]; default?: true }
export const isBranching = (type: string): boolean => type === IF || type === SWITCH || type === CHOOSE || isBinding(type);
/** What is always there in one of them, besides the cases. */
export const headOf = (type: string): readonly string[] => (type === IF_ITEM ? ["LIST", "INDEX", "DO"] : type === IF_POSITION ? ["LIST", "VALUE", "DO"] : type === IF_KEY ? ["DICT", "KEY", "DO"] : type === IF_TOUCH ? ["DO"] : type === IF_ROLE ? ["WHO", "DO"] : type === IF ? ["COND", "DO"] : type === SWITCH ? ["VALUE"] : ["TEXT"]);

/** One block as Blockly serializes it. */
export interface BlockState {
  type: string;
  id?: string;
  x?: number;
  y?: number;
  fields?: Record<string, unknown>;
  inputs?: Record<string, { block?: BlockState; shadow?: BlockState }>;
  next?: { block?: BlockState; shadow?: BlockState };
  [k: string]: unknown;
}
/** Blocks with a letter that counts from FROM to TO in what is in EACH. True: added up, false: multiplied. */
export const SUMS: Readonly<Record<string, boolean>> = { op_sum: true, op_product: false };
/** The same letter and the same EACH, but it goes through numbers that need not be whole, picked as the working out asks for them. */
const THROUGH: ReadonlySet<string> = new Set(["op_integral", "op_derivative", "op_solve", FUNCTION_TABLE]);
export const LETTERED: readonly string[] = [...Object.keys(SUMS), ...THROUGH];
export const hasLetter = (type: string): boolean => LETTERED.includes(type);
export const INDEX_BLOCK = "op_index";
/** Works out BODY with values put in for the names in it; its lines "x = …" have an input and a field each, called these and the id of the line. */
export const SUBS = "op_subs", WHERE = "WHERE_", WHERE_NAME = "NAME_";
/** Of each of these there are two that do the same: one of the basic language, and one of the sciences, which has extraState { science: true }: both-blocks.ts. By type, and where a menu says what it is by that as well. */
export const OF_BOTH: ReadonlySet<string> = new Set(["op_add", "op_subtract", "op_multiply", "op_divide", "op_power", "op_powereach", "op_mod", "op_quotient", "op_abs", "op_round", "op_floor", "op_ceil", "op_fn1:trunc", "op_fn1:fract", "op_fn1:sign"]);
export const isOfBoth = (type: string, fn: unknown): boolean => OF_BOTH.has(type) || OF_BOTH.has(`${type}:${String(fn)}`);
export const linesOf = (b: BlockState): readonly string[] => (b.extraState as { where?: string[] } | undefined)?.where ?? [];
/** Numbers in places, each place an input: `elementName` of where it is. */
export const TABLE = "op_table";
/** What is in the places nothing was put into. */
export const FILL = "FILL";
export const MOST_AXES = 8, MOST_PLACES = 2 ** 24;
export const placesOfShape = (shape: readonly number[]): number => shape.reduce((n, length) => n * length, 1);
export const isShape = (shape: unknown): shape is number[] => Array.isArray(shape) && shape.length >= 1 && shape.length <= MOST_AXES && shape.every((n) => Number.isInteger(n) && n >= 1) && placesOfShape(shape as number[]) <= MOST_PLACES;
export const elementName = (at: readonly number[]): string => `C${at.join("_")}`;
export const shapeOfTable = (b: BlockState): readonly number[] => (b.extraState as { shape: number[] }).shape;
/** The other way round; null: that is not the name of a place in there. */
export function placeNamed(name: string, shape: readonly number[]): number[] | null {
  if (!/^C\d+(?:_\d+)*$/.test(name)) return null;
  const at = name.slice(1).split("_").map(Number);
  return at.length === shape.length && at.every((i, d) => i < shape[d]!) && elementName(at) === name ? at : null;
}
/** The first axis counts most. */
export const inOrder = (a: readonly number[], b: readonly number[]): number => { const d = a.findIndex((i, k) => i !== b[k]); return d < 0 ? 0 : a[d]! - b[d]!; };
/** Every place there is, the last axis fastest. For small ones: it is a list of all of them. */
export const placesIn = (shape: readonly number[]): number[][] => shape.reduce<number[][]>((all, n) => all.flatMap((at) => Array.from({ length: n }, (_, i) => [...at, i])), [[]]);
/** What is wrong with one, if anything is. */
function wrongTable(b: BlockState): string | null {
  const shape = isObj(b.extraState) ? b.extraState.shape : undefined;
  if (!isShape(shape)) return `shape is not 1 to ${MOST_AXES} whole numbers from 1, with ${MOST_PLACES} places at most`;
  const odd = Object.keys(b.inputs ?? {}).find((k) => k !== FILL && !placeNamed(k, shape));
  return odd ? `inputs have one that is no place in it: ${odd}` : null;
}
/** Tables that are worked out: one value everywhere, one for each index, one drawn for each place. Each axis has an id. */
export const FILLED = "op_filled", TABULATE = "op_tabulate", RANDOM_TABLE = "op_randomtable", RESHAPE = "op_reshape", SIZE = "SIZE_", AXIS_NAME = "NAME_";
const HOLDS_BESIDES: Readonly<Record<string, readonly string[]>> = { [FILLED]: ["VALUE"], [TABULATE]: ["EACH"], [RANDOM_TABLE]: [], [RESHAPE]: ["A", "FILL"] };
export const hasSizes = (type: string): boolean => Object.hasOwn(HOLDS_BESIDES, type);
/** The loop that goes through a list. What the one it is at is called is in its field INDEX, like the letter of a sum, and its id where that of a sum is. */
export const FOREACH = "control_foreach";
/** The loop that goes through numbers. Its axes have an id each, like those of a table, and what is said of an axis is in sockets of these names and the id. */
export const FOR = "control_for", BREAK = "control_break", FROM = "FROM_", TO = "TO_", STRIDE = "STEP_";
export const axesOf = (b: BlockState): readonly string[] => (hasSizes(b.type) || b.type === FOR || b.type === SEQUENCE ? (b.extraState as { axes: string[] }).axes : []);
/** One place of a table, by what its indices are worked out to be. */
/** A row of numbers, each worked out of the one before it. Two axes: what stands for that one, and the number of the one it is at. */
export const SEQUENCE = "op_sequence";
/** One line cast like RAYCAST, and one of the things it gives, for where a value is asked for: a condition, a sum. And the menus that say which one, on the distances and on this. */
export const RAY = "sensing_ray", READ = "READ", MET = "MET";
/** A function of a matrix as a whole, by its name in SciPy. */
export const MATRIX_FN = "op_matrixfn", MATRIX_FN_NAMES: readonly string[] = ["sqrtm", "logm", "sinm", "cosm", "tanm", "sinhm", "coshm", "tanhm"];
/** Menus on a block that say which of several things it is about. By field; the first is what one from the palette has, and what is meant where the file says nothing. What is as usual unless somebody says otherwise is no menu but a keyword: keywords.ts. */
export const HABITS: Readonly<Record<string, Readonly<Record<string, readonly string[]>>>> = {
  motion_distance: { [READ]: ["distance", "direction", "dx", "dy"] }, motion_distancexy: { [READ]: ["distance", "direction", "dx", "dy"] }, [RAY]: { [MET]: ["hit", "distance", "x", "y", "actor"] }, [FIT]: { MODEL: MODELS },
};
export const habitOf = (type: string, field: string, fields: Readonly<Record<string, unknown>> | undefined): string => String(fields?.[field] ?? HABITS[type]![field]![0]);
const wrongHabit = (b: BlockState): string | undefined => Object.entries(HABITS[b.type] ?? {}).find(([f, all]) => !all.includes(habitOf(b.type, f, b.fields)))?.[0];
export const AT = "op_at", WITH = "op_with", INDEX_AT = "I";
export const takesIndices = (type: string): boolean => type === AT || type === WITH;
export const indicesOf = (b: BlockState): number => (b.extraState as { indices: number }).indices;
/** Something in it is worked out again and again, for a letter that counts. */
export const goesThrough = (type: string): boolean => hasLetter(type) || type === TABULATE || type === SEQUENCE;
function wrongAxes(b: BlockState): string | null {
  const axes = isObj(b.extraState) ? b.extraState.axes : undefined;
  if (!(Array.isArray(axes) && axes.length >= 1 && axes.length <= MOST_AXES && axes.every((q) => typeof q === "string" && q) && new Set(axes).size === axes.length)) return `axes are not 1 to ${MOST_AXES} ids, each of them once`;
  if (b.type === SEQUENCE && axes.length !== 2) return "axes are not two";
  if ((b.type === TABULATE || b.type === FOR || b.type === SEQUENCE) && !axes.every((q) => { const name = b.fields?.[AXIS_NAME + q]; return typeof name === "string" && name.trim(); })) return "axes have one without a name";
  if (b.type === FOR || b.type === SEQUENCE) return null;
  if (b.type === RANDOM_TABLE && !["rand", "randn"].includes(String(b.fields?.FN))) return `numbers are drawn in a way this version does not know: ${String(b.fields?.FN)}`;
  const odd = Object.keys(b.inputs ?? {}).find((k) => !HOLDS_BESIDES[b.type]!.includes(k) && !axes.some((q) => SIZE + q === k));
  return odd ? `inputs have one it does not take: ${odd}` : null;
}
function wrongIndices(b: BlockState): string | null {
  const n = isObj(b.extraState) ? b.extraState.indices : undefined;
  if (!(Number.isInteger(n) && (n as number) >= 1 && (n as number) <= MOST_AXES)) return `indices are not a whole number from 1 to ${MOST_AXES}`;
  const known = new Set(["A", ...(b.type === WITH ? ["VALUE"] : []), ...Array.from({ length: n as number }, (_, i) => INDEX_AT + i)]), odd = Object.keys(b.inputs ?? {}).find((k) => !known.has(k));
  return odd ? `inputs have one it does not take: ${odd}` : null;
}
/** Which letter: the id shared by a sum and the pieces taken from it. */
export const indexOf = (b: BlockState): string | undefined => (b.extraState as { index?: string } | undefined)?.index;
/** The number of one that has no name. */
export const numberOf = (b: BlockState): number | undefined => (hasLetter(b.type) || b.type === SCOPE ? (b.extraState as { number?: number } | undefined)?.number : undefined);
export const numbersIn = (blocks: BlockState[]): Set<number> => new Set([...walkBlocks(blocks)].flatMap((b) => numberOf(b) ?? []));
export interface BlocksState { languageVersion: number; blocks: BlockState[] }

/** The pictures that a work can have in it. */
export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export interface Costume {
  id: string;
  name: string;
  /** data:image/png;base64,... or another of IMAGE_TYPES; or an SVG as it is written, from <svg to </svg> (svg.ts says which are taken). Drawn looking right. */
  image: string;
  /** Pixel art: drawn large, each pixel is a square with sharp edges. Otherwise it is smooth. */
  pixelated: boolean;
  /** Stage units covered by one pixel of the picture at size 100. */
  unitsPerPixel: number;
  /** What can be touched, pressed and dragged: convex polygons in pixels of the picture, from its top left, y down. None: the opaque pixels are. */
  shapes: CollisionShape[];
}
export interface Sound {
  id: string;
  name: string;
  /** data:audio/...;base64,... An audio file exactly as it was brought in. */
  data: string;
  /** What sound_playloop plays over and over. It begins at the beginning of the file, and from `to` it goes back to `from`. None: all of it, from its end back to its beginning. */
  loop?: LoopRegion;
}
/** In seconds of the sound at its own speed, 0 <= from < to. */
export interface LoopRegion { from: number; to: number }
/** A scene has sprites in it; the app is around everything. Both are sprites themselves, without a picture of their own. */
export type SpriteKind = "sprite" | "scene" | "app";
export type Anchor = "scene" | "screen";
export interface SpriteState {
  id: string;
  name: string;
  kind: SpriteKind;
  /** The scene a sprite is in. A scene and the app are in nothing: null. */
  parentId: string | null;
  /** It takes part, as long as what it is in does. Kept until someone changes it, like a variable. */
  onStage: boolean;
  /** Of a scene, and only there: how it is seen. */
  camera?: Camera;
  /** Of a scene, and only there: #rrggbb, for whoever makes the project. Scenes saved before there were any have none. */
  colour?: string;
  /** This sprite's own costumes, in the order "next costume" walks through. */
  costumeIds: string[];
  costumeId: string;
  /** This sprite's own sounds; every sound belongs to one sprite. */
  soundIds: string[];
  /** 0 to 100, for the sounds it plays. */
  volume: number;
  x: number;
  y: number;
  /** Degrees, 90 = right, 0 = up, -90 = left. */
  direction: number;
  rotationStyle: RotationStyle;
  /** What its place is a place in: its scene, or the screen, from the middle of it, whatever the camera looks at. Of a sprite, and only written for "screen". */
  goesWith?: Anchor;
  /** Percent of the size the costume gives itself. */
  size: number;
  visible: boolean;
  scripts: BlocksState;
}
/** The app is called the same in every project, whatever a file has for it. */
export const nameOf = (s: SpriteState): string => (s.kind === "app" ? T.app : s.name);
const RANK: Readonly<Record<SpriteKind, number>> = { sprite: 0, scene: 1, app: 2 };
/** Sprites from back to front, then the scenes, then the app: whoever is in front has the first turn, so a scene starts before those in it. */
export function addInOrder<S extends { kind: SpriteKind }>(list: S[], s: S): void {
  const i = list.findIndex((q) => RANK[q.kind] > RANK[s.kind]);
  list.splice(i < 0 ? list.length : i, 0, s);
}
/** These change places among themselves, into the order given; everybody else stays where they are. */
export function reorder<S extends { id: string }>(list: S[], order: readonly string[]): void {
  const places = list.flatMap((s, i) => (order.includes(s.id) ? [i] : [])), sorted = order.map((id) => list.find((s) => s.id === id)!);
  places.forEach((at, i) => { list[at] = sorted[i]!; });
}
export interface Variable {
  /** If set, the saved value is this initial value. Runtime writes change only value. */
  initial?: Value;
  id: string;
  name: string;
  value: Value;
  shown: boolean;
  /** The one sprite it belongs to (each clone then has a value of its own), or null: shared by every sprite. */
  spriteId: string | null;
  /** A constant: a number that belongs to one kind of sprite. It is the same for the sprite and all its clones, whoever makes the project changes it on its board,
      and scripts only read it. It has no readout (shown is false). */
  constant?: true;
  /** What it was said to hold (holds.ts). Not there: anything. Something else can be in it all the same, and is not changed. Not on a constant, which is always a number. */
  holds?: Holds;
}
/** Something one script can broadcast and others can start on. Names are unique, whatever the case. */
export interface Message { id: string; name: string; params?: Param[] }
/** A read-only local under a message hat. Every receiving thread owns its own bindings. */
export const messageLocal = (param: string): string => "message/" + param;
export const SENDS = ["event_broadcast", "event_broadcastself", "event_broadcastwait"];
/** A name for some of the collision shapes, given by whoever makes the project. It is about collisions and nothing else; no name means anything to the app. */
export interface CollisionCategory { id: string; name: string }
export const firstCategories = (): CollisionCategory[] => [{ id: crypto.randomUUID(), name: T.starter.category }];
/** In a block that asks about a category: whichever. */
export const ANY_CATEGORY = "any";
export const firstMessages = (): Message[] => [{ id: crypto.randomUUID(), name: T.starter.message }];
export const sameName = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();
export type FramesPerSecond = 30 | 60;
/** A placed actor shares scripts, declarations and assets with id. born is a session label only. */
export type Instance = Pick<SpriteState, "id" | "onStage" | "x" | "y" | "direction" | "rotationStyle" | "size" | "visible" | "costumeId" | "volume" | "goesWith"> & {
  actor: string; parentId: string; own: Record<string, Value>; born?: number;
};
export interface Project {
  instances?: Instance[];
  format: typeof FORMAT;
  formatVersion: string;
  /** How often scripts take a turn. Speeds are written per frame, so this belongs to the project. */
  framesPerSecond: FramesPerSecond;
  /** Until the director says otherwise. 20 to 500. */
  beatsPerMinute: number;
  /** How much of the world the player sees, in units; whole numbers. Always written. A file without it is from when every stage was 480 x 360, and is that. */
  stage: Size;
  costumes: Costume[];
  sounds: Sound[];
  sprites: SpriteState[];
  variables: Variable[];
  messages: Message[];
  /** Messages that were sent have readouts on the stage. */
  messagesShown: boolean;
  /** At least one. Every shape is in one of them. */
  collisionCategories: CollisionCategory[];
}

/** What a menu says when there is nothing to choose. */
export const NOTHING = "-";
/** The loops, the menu that says what a round of one takes, and the socket that says how many of those. */
const LOOPS: ReadonlySet<string> = new Set(["control_forever", "control_repeat", "control_while", "control_dountil", FOR, FOREACH]);
export const isLoop = (type: string): boolean => LOOPS.has(type);
export const PACE = "PACE", PACES = ["frame", "beat", "frames", "beats", "none"] as const, NO_PACE = "none", EVERY = "EVERY";
/** Whether it says how many. */
export const counted = (pace: unknown): boolean => pace === "frames" || pace === "beats";
/** Only what the director says of it counts: there is one tempo, for all. */
export const DIRECTORS = "control_settempo";
/** The blocks that bring someone on stage or take them off, and what stands in their menu besides an id. */
export const STAGING: Readonly<Record<string, readonly string[]>> = { scene_enter: ["_self_", "_scene_"], scene_leave: ["_self_", "_scene_"], scene_switch: [NOTHING] };

/** Each on-stage hat declares its own arguments. Only the label can change on rename. */
export const ON_STAGE = "event_onstage", BIRTH_NAME = "BIRTH_";
export const birthIds = (b: BlockState): readonly string[] => b.type === ON_STAGE ? (b.extraState as { birth?: string[] } | undefined)?.birth ?? [] : [];
export const birthParams = (blocks: readonly BlockState[]) => blocks.flatMap((b) => birthIds(b).map((id) => ({ id, name: String(b.fields?.[BIRTH_NAME + id]) })));

export const isSpawn = (type: string): boolean => SPAWNS.some((t) => t === type);
export const GIVE = "GIVE_";
/** What stands in such a socket to be typed into. Nothing typed gives 0. */
export const BIRTH_VALUE = "la_birthvalue";
/** The arguments with a supplied value, by id. */
export const givenBy = (b: BlockState): string[] => (isSpawn(b.type) ? Object.entries(b.inputs ?? {}).flatMap(([name, { block, shadow }]) =>
  (name.startsWith(GIVE) && (block ?? (shadow && !(shadow.type === BIRTH_VALUE && shadow.fields?.TEXT === ""))) ? [name.slice(GIVE.length)] : [])) : []);

/** The board that some of a sprite's own variables are kept on, and what is written on it. */
export const BOARD = "data_board";
/** The same for its constants. And the block that names one of these: another than NAME_BLOCK, so that it does not fit where something is changed. */
export const CONSTANT_BOARD = "data_constantboard";
export const CONSTANT_BLOCK = "data_constant";
/** The same for the shared variables that these scripts import. They are named by a NAME_BLOCK. */
export const IMPORT_BOARD = "data_importboard";
export const isBoard = (type: string): boolean => type === BOARD || type === CONSTANT_BOARD || type === IMPORT_BOARD;
/** An oscilloscope: the screen is in scope-blocks.ts. What its menus have in them; the first is what a new one says. */
export const SCOPE = "signal_scope";
export const SCOPE_MENUS = { VIEW: ["time", "steps", "xy", "spectrum", "plot"], RANGE: ["auto", "fixed"], TRIGGER: ["none", "rise", "fall"], READ: ["now", "min", "max", "mean", "span", "hz"] } as const;
/** `plot`: what its buttons know it by. `number`: the animal it has, as a sum without a name. The one in the palette has neither. */
export interface ScopeShape { plot?: string; number?: number; width?: number; height?: number; advanced?: true }
/** What is wrong with one, if anything is. */
function wrongScope(b: BlockState): string | null {
  const { plot, number, width = 1, height = 1, advanced } = isObj(b.extraState) ? b.extraState : {};
  if (typeof plot !== "string" || !plot) return "buttons have no id to know it by";
  if (!(Number.isInteger(number) && (number as number) > 0)) return "number is not a whole one from 1";
  if (![width, height].every((v) => typeof v === "number" && v > 0)) return "screen is not above 0 in width and height";
  if (advanced !== undefined && advanced !== true) return "advanced is not true";
  const odd = Object.keys(b.inputs ?? {}).find((k) => k !== STEP && !CHANNELS.some((c) => CHANNEL + c === k));
  if (odd) return `inputs have one that there is no channel for: ${odd}`;
  for (const [name, list] of Object.entries(SCOPE_MENUS)) if (b.fields?.[name] !== undefined && !(list as readonly unknown[]).includes(b.fields[name])) return `${name} is not one this version knows`;
  for (const name of ["SECONDS", "LOW", "HIGH", "LEVEL"]) {
    const v = b.fields?.[name], n = typeof v === "string" ? readFraction(v)?.value : v;
    if (v !== undefined && !(typeof n === "number" && Number.isFinite(n) && (name !== "SECONDS" || (n >= LEAST_SECONDS && n <= MOST_SECONDS)))) return `${name} is not a number it can use`;
  }
  return null;
}
/** The variables or constants on a board, by id, in order. */
export const cellsOf = (b: BlockState): string[] => (isBoard(b.type) ? ((b.extraState as { cells?: string[] } | undefined)?.cells ?? []) : []);
/** The shared variables that these scripts import, by id. Read off what was declared, not off what is used. */
export const importsOf = (blocks: BlockState[]): Set<string> => new Set([...walkBlocks(blocks)].flatMap((b) => (b.type === IMPORT_BOARD ? cellsOf(b) : [])));
/** The variable or constant that a block names. */
export const variableOf = (b: BlockState): string | undefined => (b.fields?.VAR as { id?: string } | undefined)?.id;
/** The blocks that do something to a variable which a block in this input names, and the block that names one. */
export const CELL = "CELL";
export const NAME_BLOCK = "data_get";
export const isCellBlock = (type: string): boolean => type === NAME_BLOCK;
/** They change the list that is in a variable. */
export const changesList = (type: string): boolean => type === "list_add" || type === "list_insert" || type === "list_replace" || type === "list_delete";
export const takesCell = (type: string): boolean => type === "op_weight" || type === "op_gradient" || type === "data_setcell" || type === "data_changecell" || type === "data_showcell" || type === "data_hidecell" || changesList(type) || type === "dict_set" || type === "dict_delete";

/** The app is in no scene. It has no place, no looks, no camera and no clones, and this is about one of these. Its palette goes without such blocks, and they do nothing in its scripts. */
export const needsScene = (type: string): boolean => /^(?:motion|looks|camera)_/.test(type) || NEEDS_SCENE.has(type);
const NEEDS_SCENE: ReadonlySet<string> = new Set(["event_click", "event_clickbutton", "actor_clones", IF_TOUCH, "control_clone", "control_clonerelative", "control_cloneabsolute", "sensing_touching", "sensing_touchingcategory", "sensing_touchingxy", RAYCAST, RAY, "sensing_mousex", "sensing_mousey"]);

const RAYS: ReadonlySet<string> = new Set([RAYCAST, RAY]);

export class ProjectError extends Error {}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const fail = (what: string): never => { throw new ProjectError(what); };
const str = (v: unknown, at: string): string => (typeof v === "string" ? v : fail(`${at} is not text`));
const num = (v: unknown, at: string): number => (typeof v === "number" && Number.isFinite(v) ? v : fail(`${at} is not a number`));
const bool = (v: unknown, at: string): boolean => (typeof v === "boolean" ? v : fail(`${at} is not true / false`));
const arr = (v: unknown, at: string): unknown[] => (Array.isArray(v) ? v : fail(`${at} is not a list`));
const cameraIn = (v: unknown, at: string): Camera => {
  const c = isObj(v) ? { ...point(v, at), zoom: num(v.zoom, `${at} zoom`), angle: num(v.angle, `${at} angle`) } : fail(`${at} is broken`);
  return c.zoom > 0 ? c : fail(`${at} zoom is not above 0`);
};
const point = (v: unknown, at: string): Point => (isObj(v) ? { x: num(v.x, `${at} x`), y: num(v.y, `${at} y`) } : fail(`${at} is broken`));
const unique = (ids: string[], at: string): void => { if (new Set(ids).size !== ids.length) fail(`${at} has two entries with the same id`); };

export function* walkBlocks(blocks: BlockState[]): Generator<BlockState> {
  const stack = [...blocks];
  while (stack.length) {
    const b = stack.pop()!;
    if (!isObj(b) || typeof b.type !== "string") throw new ProjectError("a block is broken");
    yield b;
    for (const c of [...Object.values(b.inputs ?? {}), ...(b.next ? [b.next] : [])]) {
      if (c.block) stack.push(c.block);
      if (c.shadow) stack.push(c.shadow);
    }
  }
}

const colourOf = (v: unknown, at: string): string => (typeof v === "string" && /^#[0-9a-f]{6}$/.test(v) ? v : fail(`${at} is not a colour`));
/** Numbers that JSON cannot write are { number: "NaN" } and the like. */
const anyNumber = (v: unknown): unknown => (isObj(v) && ["Infinity", "-Infinity", "NaN"].includes(String(v.number)) ? Number(v.number) : v);
/** One of IMAGE_TYPES as a data: address. */
const isEmbedded = (image: string): boolean => { const kind = IMAGE_TYPES.find((t) => image.startsWith(`data:${t};base64,`)); return !!kind && /^[A-Za-z0-9+/=]+$/.test(image.slice(`data:${kind};base64,`.length)); };
function readValue(v: unknown, at: string): Value {
  if (isObj(v) && "dict" in v) {
    if ("list" in v) return fail(`${at} is both a dictionary and a list`);
    const pairs = arr(v.dict, `${at} dictionary`).map((row, i): Pair => {
      const here = `${at} dictionary row ${i}`;
      if (!Array.isArray(row) || row.length !== 2) return fail(`${here} needs one key and one value`);
      const key = readItem(row[0], `${here} key`);
      if (!isDictKey(key)) return fail(`${here} has an invalid key`);
      return [key, readItem(row[1], `${here} value`)];
    });
    const dict = { pairs };
    for (const [i, [key]] of pairs.entries()) if (position(dict, key) !== i) return fail(`${at} has a duplicate dictionary key at row ${i}`);
    return dict;
  }
  if (!isObj(v) || !("list" in v)) return readItem(v, at);
  const items = arr(v.list, `${at} list`).map((x, i) => {
    if (isObj(x) && "list" in x) return fail(`${at} has a list in a list`);
    return readItem(x, `${at} item ${i}`);
  });
  return { items };
}
function readActor(v: unknown, at: string): Actor {
  if (isObj(v) && "actor" in v) { const id = str(v.actor, `${at} actor`); return { actor: id, of: v.of === undefined ? id : str(v.of, at + " of") }; }
  if (isObj(v) && "lost" in v) return { actor: str(v.lost, `${at} lost`), of: str(v.of, `${at} of`), lost: true };
  return fail(`${at} is not a sprite reference`);
}
function readItem(v: unknown, at: string): ItemValue {
  if (isObj(v) && "shape" in v) {
    const part = (list: unknown): number[] => arr(list, `${at} value`).map((x) => { const n = anyNumber(x); return typeof n === "number" ? n : fail(`${at} has something among its numbers that is none`); });
    const { shape } = v, re = part(v.re), im = v.im === undefined ? null : part(v.im);
    if (!(Array.isArray(shape) && shape.every((n) => Number.isSafeInteger(n) && n >= 0) && (shape.length || im))) return fail(`${at} has a value with a shape that is none`);
    if (re.length !== shape.reduce((n: number, d: number) => n * d, 1) || (im && im.length !== re.length)) return fail(`${at} has not as many numbers as its shape says`);
    return im ? fromParts(shape as number[], re, im) : fromFlat(shape, re) as Tensor;
  }
  if (isObj(v) && "action" in v) return { action: str(v.action, `${at} action`), receiver: readActor(v.receiver, `${at} receiver`) };
  if (isObj(v) && ("actor" in v || "lost" in v)) return readActor(v, at);
  if (isObj(v) && "image" in v) {
    const image = str(v.image, `${at} image`), unitsPerPixel = num(v.unitsPerPixel, `${at} unitsPerPixel`);
    if (!isEmbedded(image)) fail(`${at} has a picture that is not an embedded one`);
    if (!(unitsPerPixel > 0)) fail(`${at} has a picture whose unitsPerPixel is not above 0`);
    return { picture: newId(), pixelated: bool(v.pixelated, `${at} pixelated`), unitsPerPixel, dots: null, image };
  }
  const value = anyNumber(v);
  return typeof value === "number" || typeof value === "string" || typeof value === "boolean" ? value : fail(`${at} has no value`);
}
function loopOf(q: unknown, at: string): LoopRegion {
  if (!isObj(q)) return fail(`${at} is broken`);
  const from = num(q.from, `${at} from`), to = num(q.to, `${at} to`);
  if (!(from >= 0 && from < to)) fail(`${at} does not go from one place to a later one`);
  return { from, to };
}
/** Read a project strictly: anything this version cannot read is an error with a reason, nothing is patched up. */
/** `knownBlocks`: the types a script may have in it; null: they are not looked up. */
export function parseProject(text: string, knownBlocks: ReadonlySet<string> | null): Project {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return fail("not a JSON file"); }
  if (!isObj(raw) || raw.format !== FORMAT) return fail(T.notOurs);
  const formatVersion = str(raw.formatVersion, "formatVersion");
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(formatVersion);
  if (!m) return fail(`formatVersion ${formatVersion} is not a version`);
  if (Number(m[1]) !== Number(FORMAT_VERSION.split(".")[0])) return fail(`file format ${formatVersion}, this app reads ${FORMAT_VERSION}`);
  if (raw.savedWith !== undefined) str(raw.savedWith, "savedWith"); // not kept: whoever saves it next writes their own

  const collisionCategories = arr(raw.collisionCategories, "collisionCategories").map((q, i): CollisionCategory => {
    if (!isObj(q)) return fail(`collision category ${i + 1} is broken`);
    return { id: str(q.id, `collision category ${i + 1} id`), name: str(q.name, `collision category ${i + 1} name`) };
  });
  if (!collisionCategories.length) fail("there are no collision categories");
  unique(collisionCategories.map((q) => q.id), "collision categories");
  if (new Set(collisionCategories.map((q) => q.name.toLowerCase())).size !== collisionCategories.length) fail("two collision categories have the same name");
  const isCategory = (id: unknown): boolean => collisionCategories.some((q) => q.id === id);

  const costumes = arr(raw.costumes, "costumes").map((c, i): Costume => {
    const at = `costume ${i + 1}`;
    if (!isObj(c)) return fail(`${at} is broken`);
    const image = str(c.image, `${at} image`);
    if (isSvg(image)) { const size = readSvg(image); if (typeof size === "string") fail(`the SVG of ${at} ${size}`); } else if (!isEmbedded(image)) fail(`${at} is not an embedded picture`);
    if (typeof c.pixelated !== "boolean") return fail(`${at} does not say whether it is pixelated`);
    const unitsPerPixel = num(c.unitsPerPixel, `${at} unitsPerPixel`);
    if (!(unitsPerPixel > 0)) fail(`${at} unitsPerPixel is not above 0`);
    const shapes = arr(c.shapes, `${at} shapes`).map((q, j): CollisionShape => {
      const which = `${at} shape ${j + 1}`;
      if (!isObj(q)) return fail(`${which} is broken`);
      if (!isCategory(q.category)) fail(`${which} has no category that is in the file`);
      const points = arr(q.points, `${which} points`).map((r): Point => (isObj(r) ? { x: num(r.x, `${which} x`), y: num(r.y, `${which} y`) } : fail(`${which} has a broken point`)));
      if (!isConvex(points)) fail(`${which} is not a convex polygon`);
      return { category: q.category as string, points };
    });
    return { id: str(c.id, `${at} id`), name: str(c.name, `${at} name`), image, pixelated: c.pixelated, unitsPerPixel, shapes };
  });
  unique(costumes.map((c) => c.id), "costumes");
  const costumeIds = new Set(costumes.map((c) => c.id));

  const sounds = arr(raw.sounds, "sounds").map((c, i): Sound => {
    const at = `sound ${i + 1}`;
    if (!isObj(c)) return fail(`${at} is broken`);
    const data = str(c.data, `${at} data`);
    if (!/^data:[\w.+-]+\/[\w.+-]+;base64,[A-Za-z0-9+/=]+$/.test(data)) fail(`${at} is not an embedded audio file`);
    return { id: str(c.id, `${at} id`), name: str(c.name, `${at} name`), data, ...(c.loop === undefined ? {} : { loop: loopOf(c.loop, `${at} loop`) }) };
  });
  unique(sounds.map((c) => c.id), "sounds");
  const soundIds = new Set(sounds.map((c) => c.id));

  const variables = arr(raw.variables, "variables").map((v, i): Variable => {
    const at = `variable ${i + 1}`;
    if (!isObj(v)) return fail(`${at} is broken`);
    const value = readValue(v.value, at);
    if (v.temporary !== undefined && (v.temporary !== true || v.constant)) fail(at + " has an invalid temporary flag");
    if (v.constant !== undefined) {
      if (v.constant !== true) fail(`${at} constant is not true`);
      num(value, `${at}, a constant, value`);
      if (v.spriteId === null || v.shown !== false) fail(`${at} is a constant and is shared, shown or both`);
    }
    if (v.holds !== undefined && (!isHolds(v.holds) || v.constant)) fail(`${at} holds something else than it can`);
    return { ...(v.temporary ? { initial: value } : {}), id: str(v.id, `${at} id`), name: str(v.name, `${at} name`), value, shown: bool(v.shown, `${at} shown`), spriteId: v.spriteId === null ? null : str(v.spriteId, `${at} spriteId`), ...(v.constant ? { constant: true } : {}), ...(isHolds(v.holds) ? { holds: v.holds } : {}) };
  });
  unique(variables.map((v) => v.id), "variables");

  const messages = arr(raw.messages, "messages").map((q, i): Message => {
    if (!isObj(q)) return fail(`message ${i + 1} is broken`);
    const parts = q.params === undefined ? [] : readParts(q.params);
    const params = parts.filter(isParam);
    if (params.length !== parts.length || params.some(p => p.default !== undefined) || new Set(params.map(p => p.name.trim().toLowerCase())).size !== params.length) fail("invalid message parameters");
    return { ...(params.length ? {params} : {}), id: str(q.id, `message ${i + 1} id`), name: str(q.name, `message ${i + 1} name`) };
  });
  unique(messages.flatMap(q => (q.params ?? []).map(p => p.param)), "message parameters");
  unique(messages.map((q) => q.id), "messages");
  if (new Set(messages.map((q) => q.name.toLowerCase())).size !== messages.length) fail("two messages have the same name");
  const messagesShown = bool(raw.messagesShown, "messagesShown");

  const sprites = arr(raw.sprites, "sprites").map((s, i): SpriteState => {
    const at = `sprite ${i + 1}`;
    if (!isObj(s)) return fail(`${at} is broken`);
    const own = arr(s.costumeIds, `${at} costumeIds`).map((c) => str(c, `${at} costume id`));
    const costumeId = str(s.costumeId, `${at} costumeId`);
    if (!own.length) fail(`${at} has no costumes`);
    for (const c of [...own, costumeId]) if (!costumeIds.has(c)) fail(`${at} uses a costume that is not in the file`);
    const heard = arr(s.soundIds, `${at} soundIds`).map((c) => str(c, `${at} sound id`));
    if (heard.some((c) => !soundIds.has(c))) fail(`${at} has a sound that is not in the file`);
    const volume = num(s.volume, `${at} volume`);
    if (volume < 0 || volume > 100) fail(`${at} volume is not between 0 and 100`);
    const rs = s.rotationStyle;
    const rotationStyle = rs === "left-right" || rs === "all" || rs === "none" ? rs : fail(`${at} rotationStyle is unknown`);
    if (!isObj(s.scripts)) return fail(`${at} has no scripts`);
    const blocks = arr(s.scripts.blocks, `${at} scripts`) as BlockState[];
    for (const b of walkBlocks(blocks)) {
      if (knownBlocks && !knownBlocks.has(b.type)) fail(`${at} uses a block this version does not know: ${b.type}`);
      if (b.type === "debug_note") {
        str(b.fields?.TEXT, `${at} note`);
        if (Object.keys(b.inputs ?? {}).length) fail(`${at} has a note with an input`);
        if (b.extraState !== undefined) {
          const size = b.extraState;
          if (!isObj(size) || typeof size.width !== "number" || !Number.isFinite(size.width) || size.width < 106 ||
            (size.height !== undefined && (typeof size.height !== "number" || !Number.isFinite(size.height) || size.height < 60))) fail(`${at} has an invalid note size`);
        }
      }
      if (b.type === "op_format") {
        const source = str(b.fields?.TEMPLATE, `${at} ${b.type}`);
        try { readTemplate(source); } catch (e) { fail(`${at} has ${JSON.stringify(source)}: ${(e as Error).message}`); }
      }
      const options = b.type === "crypto_hash" ? hashes : b.type === "crypto_key" ? purposes : null;
      if (options && !options.includes(String(b.fields?.FN))) fail(`${at} uses an unknown algorithm in ${b.type}`);
      const calc = calcOf(b.type);
      if (calc && !runOf(calc, fnOf(b.type, b.fields))) fail(`${at} uses a function this version does not know: ${String(fnOf(b.type, b.fields))}`);
      const odd = calc && Object.keys(b.inputs ?? {}).find((k) => !inputsOf(calc, b.fields?.FN).includes(k) && !keywordOf(b.type, k));
      if (odd) fail(`${at} has a ${b.type} ${String(b.fields?.FN ?? "")} with an input it does not take: ${odd}`);
      if (b.type === "control_stopscripts" && b.fields?.WHO !== "self" && b.fields?.WHO !== "tree") fail(`${at} has an unknown range of scripts to stop`);
      if (b.type === TIMED_BLOCK) {
        const takes = parametersOf(b.type, b.fields?.FN);
        if (!takes) return fail(`${at} uses a function this version does not know: ${String(b.fields?.FN)}`);
        const not = Object.keys(b.inputs ?? {}).find((k) => !takes.some((q) => q.name === k));
        if (not) fail(`${at} has a ${b.type} ${String(b.fields?.FN)} with an input it does not take: ${not}`);
      }
      if (b.type === SCOPE) { const wrong = wrongScope(b); if (wrong) fail(`${at} has a scope whose ${wrong}`); }
      if (isButton(b.type)) { const wrong = wrongButton(b); if (wrong) fail(`${at} has a ${b.type} whose ${wrong}`); }
      if (b.type === TABLE) { const wrong = wrongTable(b); if (wrong) fail(`${at} has a table whose ${wrong}`); }
      if (b.type === MATRIX_FN && !MATRIX_FN_NAMES.includes(String(b.fields?.FN))) fail(`${at} uses a function this version does not know: ${String(b.fields?.FN)}`);
      { const f = wrongHabit(b); if (f) fail(`${at} has a ${b.type} with a ${f} this version does not know: ${String(b.fields?.[f])}`); }
      { const odd = wrongPick(b); if (odd !== null) fail(`${at} has a ${b.type} with a choice this version does not know: ${odd}`); }
      if (hasSizes(b.type) || b.type === SEQUENCE || takesIndices(b.type)) { const wrong = !takesIndices(b.type) ? wrongAxes(b) : wrongIndices(b); if (wrong) fail(`${at} has a ${b.type} whose ${wrong}`); }
      if (b.type === FOR) {
        const wrong = wrongAxes(b), known = new Set(["DO", EVERY, ...(wrong ? [] : axesOf(b).flatMap((q) => [FROM + q, TO + q, STRIDE + q]))]), odd = Object.keys(b.inputs ?? {}).find((k) => !known.has(k));
        if (wrong ?? odd) fail(`${at} has a ${b.type} whose ${wrong ?? `inputs have one it does not take: ${odd}`}`);
      }
      if (b.type === FOREACH || isBinding(b.type)) {
        if (!isObj(b.extraState) || !str(b.extraState.index, `${at} ${b.type} index`)) fail(`${at} has a ${b.type} without an index`);
        if (b.type === FOREACH && !str(b.fields?.INDEX, `${at} ${b.type} name`).trim()) fail(`${at} has a ${b.type} that does not say what each is called`);
      }
      if (b.type === ON_STAGE && b.extraState !== undefined) {
        if (!isObj(b.extraState)) fail(`${at} has an invalid birth declaration`);
        const args = (b.extraState as { birth?: unknown }).birth;
        if (args !== undefined && (!Array.isArray(args) || !args.every((id) => typeof id === "string" && id && typeof b.fields?.[BIRTH_NAME + id] === "string" && String(b.fields[BIRTH_NAME + id]).trim()))) fail(`${at} has invalid birth parameters`);
      }
      if (SEVERAL.has(b.type)) { const wrong = wrongOuts(b); if (wrong) fail(`${at} has a ${b.type} whose ${wrong}`); }
      const sum = hasLetter(b.type);
      if (sum || b.type === INDEX_BLOCK) {
        if (!isObj(b.extraState) || !str(b.extraState.index, `${at} ${b.type} index`)) fail(`${at} has a ${b.type} without an index`);
        if (sum) {
          const name = str(b.fields?.INDEX, `${at} ${b.type} name`), { number } = b.extraState as { number?: unknown };
          if (name !== name.trim()) fail(`${at} has a ${b.type} with spaces round its name`);
          if (name ? number !== undefined : !(Number.isInteger(number) && (number as number) > 0)) fail(`${at} has a ${b.type} that needs either a name or a number from 1`);
        }
      }
      if (b.type === SUBS) {
        const where = isObj(b.extraState) ? b.extraState.where ?? [] : [];
        if (!(Array.isArray(where) && where.every((q) => typeof q === "string" && q) && new Set(where).size === where.length)) return fail(`${at} has a formula whose lines are not ids, each of them once`);
        for (const q of where) if (!str(b.fields?.[WHERE_NAME + q], `${at} ${b.type} name`).trim()) fail(`${at} has a formula with a line without a name`);
        const odd = Object.keys(b.inputs ?? {}).find((k) => k !== "BODY" && !where.some((q: string) => WHERE + q === k));
        if (odd) fail(`${at} has a formula with something in a line it does not have: ${odd}`);
      }
      if (isObj(b.extraState) && b.extraState.science !== undefined && !(b.extraState.science === true && isOfBoth(b.type, b.fields?.FN))) fail(`${at} has a ${b.type} that is not of the sciences as it says`);
      if (isObj(b.extraState) && b.extraState.sameLine !== undefined && b.extraState.sameLine !== true) fail(`${at} has a ${b.type} whose sameLine is not true`);
      const alias = isObj(b.extraState) ? b.extraState.alias : undefined;
      if (alias !== undefined && !(typeof alias === "string" && alias.trim())) fail(`${at} has a ${b.type} whose alias is not text`);
      const breaks = isObj(b.extraState) ? b.extraState.breaks : undefined;
      if (breaks !== undefined && !(Array.isArray(breaks) && breaks.length && breaks.every((q) => typeof q === "string") && new Set(breaks).size === breaks.length)) fail(`${at} has a ${b.type} whose breaks are not names of inputs`);
      if (isBranching(b.type)) {
        const { cases = [], default: otherwise } = isObj(b.extraState) ? b.extraState : {};
        if (!(Array.isArray(cases) && cases.every((q) => typeof q === "string" && q) && new Set(cases).size === cases.length)) return fail(`${at} has a ${b.type} whose cases are not ids, each of them once`);
        if (isBinding(b.type) && cases.length) fail(`${at} has a ${b.type} with extra cases`);
        if (otherwise !== undefined && (otherwise !== true || b.type === CHOOSE)) fail(`${at} has a ${b.type} whose default is not true`);
        const known = new Set([...headOf(b.type), ...cases.flatMap((q: string) => [CASE + q, CASE_DO + q]), ...(otherwise ? [ELSE] : [])]), odd = Object.keys(b.inputs ?? {}).find((k) => !known.has(k));
        if (odd) fail(`${at} has a ${b.type} with something in a branch it does not have: ${odd}`);
      }
      if (isSpawn(b.type) && b.fields?.LIFE !== undefined && !["scene","keep"].includes(String(b.fields.LIFE))) fail(at + " unknown lifetime");
      const message = b.fields?.MESSAGE;
      if (message !== undefined && !messages.some((q) => q.id === message)) fail(`${at} uses a message that is not in the file`);
      if (b.type === "sensing_touchingcategory" || b.type === IF_TOUCH) for (const f of ["MINE", "THEIRS"]) if (b.fields?.[f] !== ANY_CATEGORY && !isCategory(b.fields?.[f])) fail(`${at} uses a collision category that is not in the file`);
      if (RAYS.has(b.type)) {
        if (b.fields?.THEIRS !== ANY_CATEGORY && !isCategory(b.fields?.THEIRS)) fail(`${at} uses a collision category that is not in the file`);
      }
      if (isLoop(b.type)) {
        const every = b.inputs?.[EVERY], to = b.fields?.[PACE];
        if (!(PACES as readonly unknown[]).includes(to)) fail(`${at} has a loop that does not say what a round of it takes`);
        if (!!(every?.block ?? every?.shadow) !== counted(to)) fail(counted(to) ? `${at} has a loop that does not say every how many` : `${at} has a loop that says how many and counts nothing`);
      }
      const sound = b.fields?.SOUND;
      if (sound !== undefined && sound !== NOTHING && !soundIds.has(sound as string)) fail(`${at} uses a sound that is not in the file`);
      if (takesCell(b.type)) {
        const named = b.inputs?.[CELL];
        if (named && !(named.block && !named.shadow && isCellBlock(named.block.type))) fail(`${at} has a ${b.type} with something in its socket that does not name a variable`);
      }
      if (isBoard(b.type)) {
        if (b.fields?.TITLE !== undefined && typeof b.fields.TITLE !== "string") fail(`${at} has a board whose title is not text`);
        if (Object.keys(b.inputs ?? {}).length) fail(`${at} has a board with something plugged into it`);
        const { cells = [], width = 1 } = b.extraState === undefined ? {} : isObj(b.extraState) ? b.extraState : { cells: null };
        if (!(typeof width === "number" && width > 0)) fail(`${at} has a board whose width is not a number above 0`);
        if (!(Array.isArray(cells) && cells.every((q) => typeof q === "string"))) fail(`${at} has a board whose cells are not ids of variables`);
      }
    }
    unique([...walkBlocks(blocks)].flatMap((b) => [...Object.values(outsOf(b)), ...birthIds(b)]), `${at}, outputs,`);
    unique([...walkBlocks(blocks)].flatMap((b) => (b.type === SCOPE ? plotOf(b)! : [])), `${at}, scopes,`);
    const size = num(s.size, `${at} size`);
    const { kind } = s;
    if (kind !== "sprite" && kind !== "scene" && kind !== "app") return fail(`${at} has no kind, or one this version does not know`);
    const parentId = s.parentId === null ? null : str(s.parentId, `${at} parentId`);
    if (kind === "sprite" && parentId === null) fail(`${at} (${String(s.name)}) is in no scene: its parentId is null`);
    if (kind !== "sprite" && parentId !== null) fail(`${at} is a ${kind} inside another, which this version does not know`);
    const onStage = bool(s.onStage, `${at} onStage`);
    if (kind === "app" && !onStage) fail("the app is not on stage");
    return {
      id: str(s.id, `${at} id`), name: str(s.name, `${at} name`), kind, parentId, onStage, ...(kind === "scene" ? { camera: cameraIn(s.camera, `${at} camera`), ...(s.colour === undefined ? {} : { colour: colourOf(s.colour, `${at} colour`) }) } : {}), costumeIds: own, costumeId, soundIds: heard, volume,
      x: num(s.x, `${at} x`), y: num(s.y, `${at} y`), direction: num(s.direction, `${at} direction`), rotationStyle, ...(s.goesWith === undefined ? {} : kind === "sprite" && s.goesWith === "screen" ? { goesWith: "screen" as const } : fail(`${at} goesWith is unknown`)), size,
      visible: bool(s.visible, `${at} visible`), scripts: { languageVersion: num(s.scripts.languageVersion, `${at} languageVersion`), blocks },
    };
  });
  unique(sprites.map((s) => s.id), "sprites");
  // Resolve before checking sockets, independently of sprite order. A second version of the same declaration is ambiguous.
  const declarations = new Map<string, Procedure>(), commands = new Map<string, Procedure>();
  try {
    for (const s of sprites) for (const b of s.scripts.blocks) if (isDeclaration(b.type) && isObj(b.extraState) && "parts" in b.extraState) {
      const p = readProcedure(b);
      if (declarations.has(p.id)) fail(`two declarations of custom block ${p.id}`);
      declarations.set(p.id, p);
      if (b.type === RECEIVE) commands.set(p.id, p);
    }
    for (const s of sprites) {
      for (const b of s.scripts.blocks) if (isDeclaration(b.type) && isObj(b.extraState)) {
        const id = str(b.extraState.id, "declaration id");
        if (!("parts" in b.extraState) && Object.keys(b.extraState).length !== 1) fail("a declaration reference has extra fields");
        b.extraState = declarations.get(id) ?? fail(`missing declaration ${id}`);
        if ((b.type === RECEIVE) !== commands.has(id)) fail(`wrong kind of declaration ${id}`);
      }
      checkProcedures([...walkBlocks(s.scripts.blocks)], commands);
    }
  } catch (e) { fail((e as Error).message); }
  const apps = sprites.filter((s) => s.kind === "app").length, scenes = sprites.filter((s) => s.kind === "scene");
  if (apps !== 1) fail(apps ? "there are two apps" : "there is no app");
  if (!scenes.length) fail("there are no scenes");
  for (const s of sprites) {
    if (s.parentId !== null && !sprites.some((q) => q.id === s.parentId && q.kind === "scene")) fail(`${s.name} is in a scene that is not in the file`);
    for (const b of walkBlocks(s.scripts.blocks)) {
      if ((b.type === IF_ROLE || b.type === IF_TOUCH) && !sprites.some((q) => q.kind === "sprite" && q.id === b.fields?.TARGET)) fail("unknown sprite in a role condition");
      if (b.type === "actor_clones" && b.fields?.TARGET !== "_self_" && !sprites.some(q => q.kind === "sprite" && q.id === b.fields?.TARGET)) fail("unknown sprite in a roster");
      if (b.type === TELL && b.fields?.TARGET !== undefined && !sprites.some((q) => q.kind === "sprite" && q.id === b.fields?.TARGET)) fail("unknown sprite in a command condition");
      if (!Object.hasOwn(STAGING, b.type)) continue;
      const target = b.fields?.TARGET;
      if (!STAGING[b.type]!.includes(target as string) && !sprites.some((q) => q.id === target && (b.type === "scene_switch" ? q.kind === "scene" : q.kind !== "app"))) fail(`${s.name} has a ${b.type} for someone who is not in the file`);
    }
  }
  unique(sprites.flatMap((s) => s.soundIds), "the sprites' sounds");
  for (const v of variables) if (v.spriteId !== null && !sprites.some((s) => s.id === v.spriteId)) fail(`variable ${v.name} belongs to a sprite that is not in the file`);
  const identities = new Map(sprites.map(s => [s.id, s.id]));
  const instances = (raw.instances === undefined ? [] : arr(raw.instances, "instances")).map((q, i): Instance => {
    const at = "instance " + (i + 1);
    if (!isObj(q) || !isObj(q.own)) return fail(at + " has no members");
    const actor = str(q.actor, at + " actor"), id = str(q.id, at + " id"), parentId = str(q.parentId, at + " scene");
    if (identities.has(actor)) return fail(at + " has a duplicate identity " + actor);
    identities.set(actor, id);
    const model = sprites.find(s => s.id === id && s.kind === "sprite");
    if (!model || !sprites.some(s => s.id === parentId && s.kind === "scene")) return fail(at + " has no sprite or scene");
    const costumeId = str(q.costumeId, at + " costume"), rotationStyle = q.rotationStyle, volume = num(q.volume, at + " volume");
    if (!model.costumeIds.includes(costumeId) || volume < 0 || volume > 100 || !["all","none","left-right"].includes(String(rotationStyle))) return fail(at + " has an invalid costume, rotation or volume");
    const cells = variables.filter(v => v.spriteId === id && !v.constant && v.initial === undefined);
    const own = Object.fromEntries(Object.entries(q.own).map(([key,value]) => [key, readValue(value, at + " " + key)]));
    if (cells.length !== Object.keys(own).length || cells.some(v => !Object.hasOwn(own, v.id))) return fail(at + " has different members from its sprite");
    return { actor, id, parentId, onStage: bool(q.onStage,at), costumeId, own, volume, visible: bool(q.visible,at), x:num(q.x,at), y:num(q.y,at),
      direction:num(q.direction,at), size:num(q.size,at), rotationStyle: rotationStyle as RotationStyle,
      ...(q.goesWith === undefined ? {} : q.goesWith === "screen" ? { goesWith: "screen" as const } : fail(at + " has unknown coordinates")) };
  });
  // Resolve only after every identity is registered, including forward references and cycles.
  for (const { name, value } of [...variables,...instances.flatMap(q => Object.entries(q.own).map(([name,value]) => ({name,value})))]) visitIn(value, (item) => {
    const who = actorIn(item);
    if (who && (!!who.lost === identities.has(who.actor) || (!who.lost && identities.get(who.actor) !== who.of))) {
      fail(who.lost ? `variable ${name} has a sprite in it that is lost and is in the file` : `variable ${name} has a sprite in it that is not in the file`);
    }
  });
  for (const s of sprites) {
    const names = variables.filter((v) => v.spriteId === null || v.spriteId === s.id).map((v) => v.name);
    if (new Set(names).size !== names.length) fail(`${s.name} has two variables with the same name`);
    const kept = [...walkBlocks(s.scripts.blocks)].flatMap((b) => (b.type === IMPORT_BOARD ? [] : cellsOf(b))), taken = [...walkBlocks(s.scripts.blocks)].flatMap((b) => (b.type === IMPORT_BOARD ? cellsOf(b) : []));
    for (const id of taken) if (!variables.some((v) => v.id === id && v.spriteId === null)) fail(`${s.name} imports a variable that is not a shared one of this file`);
    if (new Set(taken).size !== taken.length) fail(`${s.name} imports the same variable twice`);
    for (const b of walkBlocks(s.scripts.blocks)) if (b.type !== IMPORT_BOARD) for (const id of cellsOf(b)) if (variables.some((v) => v.id === id && !!v.constant !== (b.type === CONSTANT_BOARD))) fail(`${s.name} has a constant on a board of variables, or a variable on one of constants`);
    if (kept.some((id) => !variables.some((v) => v.id === id && v.spriteId === s.id))) fail(`${s.name} has a board with a variable that is not its own`);
    if (new Set(kept).size !== kept.length) fail(`${s.name} has a variable on two boards`);
    const loose = variables.find((v) => v.spriteId === s.id && !kept.includes(v.id));
    if (loose) fail(`${s.name} has a variable that is on no board: ${loose.name}`);
    for (const b of walkBlocks(s.scripts.blocks)) if (isCellBlock(b.type) || b.type === CONSTANT_BLOCK) {
      const id = variableOf(b), v = variables.find((q) => q.id === id && !!q.constant === (b.type === CONSTANT_BLOCK) && (q.spriteId === null || q.spriteId === s.id));
      if (!v) return fail(`${s.name} has a block that names a variable it does not have`);
      if (v.spriteId === null && !taken.includes(v.id)) fail(T.notImported(s.kind === "app" ? T.app : s.name, v.name));
    }
  }
  const fps = raw.framesPerSecond;
  const framesPerSecond: FramesPerSecond = fps === 30 || fps === 60 ? fps : fail("framesPerSecond is neither 30 nor 60");
  const measure = (v: unknown, what: string): number => { const n = num(v, `stage ${what}`); return Number.isInteger(n) && n > 0 ? n : fail(`stage ${what} is not a whole number above 0`); };
  const stage: Size = raw.stage === undefined ? { ...USUAL_STAGE } : isObj(raw.stage) ? { width: measure(raw.stage.width, "width"), height: measure(raw.stage.height, "height") } : fail("stage is broken");
  if (raw.camera !== undefined) fail("there is a camera at the top of the file; only a scene has one");
  const beatsPerMinute = typeof raw.beatsPerMinute === "number" && isTempo(raw.beatsPerMinute) ? raw.beatsPerMinute : fail("beatsPerMinute is not a number from 20 to 500");
  return { ...(instances.length ? { instances } : {}), format: FORMAT, formatVersion, framesPerSecond, beatsPerMinute, stage, costumes, sounds, sprites, variables, messages, messagesShown, collisionCategories };
}

/** Written by a newer minor version: readable, but parts this version does not know are not kept when saving. */
export function isNewerMinor(formatVersion: string): boolean {
  return Number(formatVersion.split(".")[1]) > Number(FORMAT_VERSION.split(".")[1]);
}

const writeActor = (who: Actor, known: (id: string) => boolean) => known(who.actor) ? { actor: who.actor, ...(who.of !== who.actor ? { of: who.of } : {}) } : { lost: who.actor, of: who.of };
const writeNumber = (n: number): unknown => (Number.isFinite(n) ? n : { number: String(n) });
/** See the end of what is said about the format, at the top. `known`: whether that sprite goes into the file. */
function writeItem(v: ItemValue, known: (id: string) => boolean, imageOf: (p: PictureValue) => string): unknown {
  const { kind, value } = classify(v);
  switch (kind) {
    case "number": return writeNumber(value);
    case "text": case "boolean": return value;
    case "dict": return fail("a dictionary cannot be an item");
    case "list": return fail("a variable has a list in a list");
    case "actor": return writeActor(value, known);
    case "action": return { action: value.action, receiver: writeActor(value.receiver, known) };
    case "picture": return { image: imageOf(value), pixelated: value.pixelated, unitsPerPixel: value.unitsPerPixel };
    case "complex": case "tensor": {
      const all = flat(value), im = isComplex(value) ? { im: all.map((x) => writeNumber((x as Complex<number>).im)) } : {};
      return { shape: shapeOf(value), re: all.map((x) => writeNumber(typeof x === "number" ? x : x.re)), ...im };
    }
    case "unknown": return fail("unknown value in a variable");
  }
}
/** `imageOf`: how a picture is written that did not come from a file. It takes a page (pictures.ts). */
export function writeProject(p: Project, imageOf: (p: PictureValue) => string = (q) => q.image ?? fail("a picture in a variable was not written")): string {
  const saved = new Set([...p.sprites.map(s => s.id), ...(p.instances ?? []).map(s => s.actor)]);
  const known = (id: string) => saved.has(id);
  const write = (item: ItemValue) => writeItem(item, known, imageOf);
  const pack = (v: Value) => mapIn(v, write, (key, value) => [key, value], (list) => ({ list }), (dict) => ({ dict }));
  const variables = p.variables.map(({initial,...v}) => ({ ...v, ...(initial !== undefined ? {temporary:true} : {}), value:pack(initial ?? v.value) }));
  const instances = p.instances?.map(({ born, own, ...q }) => ({ ...q, own: Object.fromEntries(p.variables
    .filter(v => v.spriteId === q.id && !v.constant && v.initial === undefined).map(v => [v.id,pack(own[v.id] ?? v.value)])) }));
  const seen = new Map<string, string>();
  const sprites = p.sprites.map((s) => {
    const blocks = s.scripts.blocks.map((b) => {
      if (!isDeclaration(b.type)) return b;
      const declaration = readProcedure(b), { id } = declaration, shape = JSON.stringify([b.type, declaration]);
      if (!seen.has(id)) { seen.set(id, shape); return b; }
      if (seen.get(id) !== shape) fail(`conflicting declarations of custom block ${id}`);
      return { ...b, extraState: { id } };
    });
    return { ...s, scripts: { ...s.scripts, blocks } };
  });
  return JSON.stringify({ ...p, instances: instances?.length ? instances : undefined, sprites, format: FORMAT, formatVersion: FORMAT_VERSION, savedWith: APP_VERSION, variables });
}
