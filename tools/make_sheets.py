"""Draws the two PDFs linked from the Help page: the blank sheets, and the practice example worked by hand.

Usage: python3 tools/make_sheets.py     (needs reportlab and the fonts named in drawing.py)

The only key letters here are the pretend ones in the app's examples. The same input always gives exactly the
same files, so a change in a PDF means a change in this program.
"""

from pathlib import Path

from drawing import (
    ACCENT,
    INK,
    LETTERS,
    MID,
    PAGE,
    PALE,
    PEN,
    SYMBOLS,
    Sheet,
    columns,
    decode,
    encode,
)
from reportlab.lib.colors import white
from reportlab.pdfgen.canvas import Canvas

OUTPUT = Path(__file__).resolve().parent.parent / "pdf"

KEY = "PRACTICEKEYLETTERSONLY"
MESSAGE = "MEETXATXQJOYHKXPMXNNNN"  # MEET AT 7:45 PM
CODE = "WMDQDRQSFEPMCQDKUEYZBO"
PADDING = "SZJTNUICVTMZQPNAEX"
# Three pretend keys for the group examples, a whole sheet each. The first two are also in the app's team example.
TEAM_KEYS = [
    "PRACTICEKEYFORPERSONONEDONOTUSEITFORREAL",
    "THISISAPRETENDKEYFORPERSONTWOONLYFORPLAY",
    "NEVERUSEWORDSASAREALKEYROLLSOMEDICEFIRST",
]


def code_row(letters, key):
    return "".join(map(encode, letters, key))


def decode_row(letters, key):
    return "".join(map(decode, letters, key))


assert code_row(MESSAGE, KEY) == CODE and decode_row(CODE, KEY) == MESSAGE
assert [len(row) for row in [CODE + PADDING, *TEAM_KEYS]] == [40] * 4

CREDIT = "Letter rows and way of working: Enigma Slide Cipher by Creative Crafthouse. Independent project, not made by them."


def footer(sheet, note=None):
    if note:
        sheet.text(sheet.left, sheet.height - 36, note, "Bold", 12)
    sheet.text(sheet.left, sheet.height - 20, CREDIT, "Body", 9, MID)


def symbol_rows(sheet, y):
    cell = (sheet.right - sheet.left - 62) / 26
    sheet.text(sheet.left, y + 13, "Letter", "Bold", 11)
    sheet.text(sheet.left, y + 30, "Symbol", "Bold", 11)
    for i in range(26):
        x = sheet.left + 62 + i * cell
        sheet.box(x, y, cell, 17, 0.5, PALE)
        sheet.box(x, y + 17, cell, 17, 0.5)
        sheet.text(x + cell / 2, y + 13, LETTERS[i], "Bold", 12, align="center")
        sheet.text(x + cell / 2, y + 30, SYMBOLS[i], "Bold", 12, align="center")


def key_page(sheet, worked=False):
    left, right = sheet.left, sheet.right
    sheet.title(
        "Key page",
        "Secret random letters. Make exactly two matching copies, one for each person.",
        "Page ______ of ______",
    )
    mid = left + (right - left) / 2
    sheet.field(left, 106, "For messages from", mid - 10)
    sheet.field(mid, 106, "to", right)
    sheet.field(left, 130, "This copy is kept by", mid - 10)
    sheet.field(mid, 130, "First used on (date)", right)
    sheet.box(left, 146, right - left, 88, 1.6, PALE, ACCENT)
    if worked:
        sheet.text(
            left + 12, 173, "Practice only. Never use this key for a real message.", "Heading", 17, ACCENT
        )
        for i, t in enumerate(
            [
                "This pretend key is made of words so that it is easy to check. A real key page is filled with random letters.",
                "The message used 22 letters, so 22 letters are crossed out, on both copies.",
                "The next message would start at box 23. Padding used no letters from this page.",
            ]
        ):
            sheet.text(left + 12, 192 + 15 * i, t, "Body", 12)
    else:
        sheet.text(left + 12, 173, "Use a letter once, then cross it out.", "Heading", 19, ACCENT)
        for i, t in enumerate(
            [
                "Start at the first letter that is not crossed out. Go left to right.",
                "Never skip, go back, or use a crossed-out letter again.",
                "Both copies get the same letters crossed out.",
            ]
        ):
            sheet.text(left + 12, 193 + 15 * i, t, "Body", 12.5)
        ex = right - 12 - 5 * 31
        sheet.text(ex, 163, "EXAMPLE", "Bold", 9.5, MID)
        for i, (l, st) in enumerate(zip("KTWBR", ["used", "used", "used", "next", None])):
            sheet.key_box(ex + i * 31, 170, 31, 34, l, st)
        sheet.text(ex + 3.5 * 31, 221, "use this one next", "Bold", 11, ACCENT, "center")
    number_width, gap, top, rows = 30, 9, 256, 11
    cell = (right - left - number_width - gap) / 10
    cell_height = (sheet.height - top - 56) / rows
    for r in range(rows):
        y = top + r * cell_height
        sheet.text(
            left + number_width - 9, y + cell_height / 2 + 4, str(r * 10 + 1), "Body", 11, MID, "right"
        )
        for i, x in enumerate(columns(left + number_width, cell, gap)):
            n = r * 10 + i
            sheet.key_box(x, y, cell, cell_height)
            if worked and n < len(KEY):
                sheet.handwriting(x + cell / 2, y + cell_height / 2 + 8, KEY[n], 25)
                sheet.line(x + 5, y + cell_height - 5, x + cell - 5, y + 5, 2, PEN)
    footer(sheet, "All crossed out? This page is finished. Destroy it and start a new one.")
    sheet.canvas.showPage()


def message_sheet(sheet, worked=False):
    left, right = sheet.left, sheet.right
    sheet.title(
        "Message sheet",
        (
            "Worked example: MEET AT 7:45 PM, coded by hand with the practice key."
            if worked
            else "Pencil and paper is all you need. Copy this page as often as you like."
        ),
        None if worked else "Sheet ______ of ______",
    )
    w3 = (right - left) / 3
    sheet.field(left, 102, "From", left + w3 - 10)
    sheet.field(left + w3, 102, "To", left + 2 * w3 - 10)
    sheet.field(left + 2 * w3, 102, "Key page", right)
    if worked:
        sheet.handwriting(left + 2 * w3 + 66, 101, "practice", 16, "left")
    w = (right - left - 10) / 2
    for x, head, lines in (
        (
            left,
            "Writing",
            [
                "1  Write the message in letters only, by the rules here.",
                "2  Copy a fresh KEY letter above each MESSAGE letter.",
                "3  Find each CODE letter with the slider or code table.",
                "4  Cross out the KEY letters you used.",
                "5  Fill empty CODE boxes with random letters. Send all 40.",
            ],
        ),
        (
            left + w + 10,
            "Rules everyone follows",
            [
                "X is a space. Spell out PERCENT.",
                "QJ means look down: until the next X, read the symbol",
                "below each letter in the two rows printed here.",
                "X NNNN is the end. Ignore everything after it.",
                "Reading: fill in KEY and CODE, and work out MESSAGE.",
            ],
        ),
    ):
        sheet.box(x, 114, w, 92, 1, PALE, MID)
        sheet.text(x + 9, 130, head, "Heading", 13, ACCENT)
        sheet.limit = x + w - 4
        for i, t in enumerate(lines):
            sheet.text(x + 9, 146 + 13.5 * i, t, "Body", 10.4)
        sheet.limit = right
    symbol_rows(sheet, 214)
    top, row_height, label_width, gap = 270, 34, 72, 7
    cell = (right - left - label_width - gap) / 10
    step = (sheet.height - 48 - top + 12) / 4
    for b in range(4):
        y = top + b * step
        xs = columns(left + label_width, cell, gap)
        for i, x in enumerate(xs):
            n = b * 10 + i
            sheet.text(x + cell / 2, y - 3, str(n + 1), "Body", 8.5, MID, "center")
            sheet.key_box(x, y, cell, row_height)
            sheet.box(x, y + row_height, cell, row_height)
            sheet.box(x, y + 2 * row_height, cell, row_height, 0.9, PALE if worked and n >= 22 else None)
            if worked:
                if n < 22:
                    sheet.handwriting(x + cell / 2, y + 25, KEY[n])
                    sheet.line(x + 5, y + row_height - 5, x + cell - 5, y + 5, 1.6, PEN)
                    sheet.handwriting(x + cell / 2, y + row_height + 25, MESSAGE[n])
                sheet.handwriting(x + cell / 2, y + 2 * row_height + 25, (CODE + PADDING)[n])
        for j, (l, sm) in enumerate((("KEY", "cross out"), ("MESSAGE", ""), ("CODE", "send this"))):
            sheet.text(
                left, y + j * row_height + (17 if sm else 21), l, "Bold", 12.5, ACCENT if j == 0 else INK
            )
            if sm:
                sheet.text(left, y + j * row_height + 28, sm, "Body", 9.5, MID)
    footer(
        sheet,
        (
            "Boxes 23 to 40 are padding: random letters written straight into CODE, with no key letters used."
            if worked
            else None
        ),
    )
    sheet.canvas.showPage()


def turn_sheet(sheet):
    left, right = sheet.left, sheet.right
    sheet.title(
        "Turn sheet", "For a group message that needs every reader. Each reader fills in one of these."
    )
    sheet.box(right - 142, 34, 142, 31, 2, PALE, ACCENT)
    sheet.text(right - 71, 55, "TURN ____ of ____", "Bold", 15, ACCENT, "center")
    w3 = (right - left) / 3
    sheet.field(left, 102, "Group message", left + w3 - 10)
    sheet.field(left + w3, 102, "Reader", left + 2 * w3 - 10)
    sheet.field(left + 2 * w3, 102, "Key page", right)
    sheet.box(left, 114, right - left, 118, 1, PALE, MID)
    w = (right - left) / 2
    sheet.text(left + 9, 131, "Your turn", "Heading", 13, ACCENT)
    sheet.text(left + w + 9, 131, "Making a group message", "Heading", 13, ACCENT)
    for x, limit_, lines in (
        (
            left + 9,
            left + w - 2,
            [
                "1  Copy the 40 letters you were given into GIVEN.",
                "2  Copy your next 40 unused key letters into KEY.",
                "3  Read each box as usual: slider arrow to KEY, find",
                "    GIVEN on the slider, write the letter above it.",
                "4  Cross out all 40 key letters. Pass on the RESULT.",
                "    After the last turn, the RESULT is the message.",
            ],
        ),
        (
            left + w + 9,
            right - 4,
            [
                "Use one message sheet for each reader. First, fill all 40",
                "MESSAGE boxes, using random letters after X NNNN.",
                "Code all 40 with the last reader's key letters. Copy the",
                "CODE row into the MESSAGE row of the next sheet, and",
                "code it with the key of the reader before.",
                "Finish with reader 1, who gets the last CODE.",
            ],
        ),
    ):
        sheet.limit = limit_
        for i, t in enumerate(lines):
            sheet.text(x, 147 + 14 * i, t, "Body", 10.8)
    sheet.limit = right
    blank_strips(sheet, 254, (("GIVEN", ""), ("KEY", "cross out"), ("RESULT", "pass this on")))
    footer(sheet)
    sheet.canvas.showPage()


def blank_strips(sheet, top, rows):
    left, right = sheet.left, sheet.right
    row_height, label_width, gap = 35, 76, 7
    cell = (right - left - label_width - gap) / 10
    step = (sheet.height - 40 - top + 14) / 4
    for b in range(4):
        y = top + b * step
        for i, x in enumerate(columns(left + label_width, cell, gap)):
            sheet.text(x + cell / 2, y - 3, str(b * 10 + i + 1), "Body", 8.5, MID, "center")
            for j, (l, _) in enumerate(rows):
                (sheet.key_box if l == "KEY" else sheet.box)(x, y + j * row_height, cell, row_height)
        for j, (l, sm) in enumerate(rows):
            sheet.text(
                left, y + j * row_height + (17 if sm else 21), l, "Bold", 12.5, ACCENT if l == "KEY" else INK
            )
            if sm:
                sheet.text(left, y + j * row_height + 28, sm, "Body", 9.5, MID)


def who_page(sheet):
    left, right = sheet.left, sheet.right
    sheet.title(
        "The practice example by hand",
        "One, two, three and four people. Pencil and paper only. No phone needed.",
    )
    y = 104

    def part(head, lines, y):
        sheet.text(left, y, head, "Heading", 14.5, ACCENT)
        for i, t in enumerate(lines):
            sheet.text(left, y + 17 + 14.5 * i, t, "Body", 12)
        return y + 17 + 14.5 * len(lines) + 15

    y = part(
        "One person",
        [
            "Write to your future self. You are the writer and the reader, so you keep both copies of the key page.",
            "Keep a key page in one place and the code in another. Pages 2 to 4 show how.",
        ],
        y,
    )
    y = part(
        "Two people",
        [
            "A writer and a reader each hold a copy of the same key page. The steps are the same. Pages 2 to 4 show how.",
            "Use a separate key page for each direction, so you never both use the same letters.",
        ],
        y,
    )
    y = part(
        "Three people: a writer and two readers who need each other",
        [
            "The writer shares one key page with reader 1 and a different one with reader 2. Both hide it.",
            "Reader 1 takes a turn and passes the result to reader 2, who sees the message. Page 5 shows how.",
        ],
        y,
    )
    y = part(
        "Four people: a writer and three readers who need each other",
        [
            "The same, with one more key page and one more turn. Page 6 shows how. Five or more work the same way."
        ],
        y,
    )
    y = part(
        "A group where each person reads alone",
        [
            "Write the message once for each person, with the key page you share with that person. See pages 2 to 4."
        ],
        y,
    )
    y = part(
        "A smaller group inside a larger one",
        ["Use only the key pages of the people you choose. The others learn nothing from the code."],
        y,
    )
    sheet.box(left, y - 6, right - left, 172, 1.2, PALE, MID)
    sheet.text(left + 12, y + 16, "What is true, and what is not", "Heading", 15, ACCENT)
    for i, (a, b) in enumerate(
        (
            ("True: ", "if one reader is missing, the others learn nothing about the words, even together."),
            (
                "True: ",
                "adding readers does not weaken the secret, as long as every key page is random, different and used once.",
            ),
            (
                "True: ",
                "the order of turns does not change the answer. Agree on it, so that nobody is missed or goes twice.",
            ),
            (
                "Not true: ",
                "that any two of three readers could open it. A group message needs every one of them.",
            ),
            (
                "Not true: ",
                "that it works without trust. The writer holds every key page, the last reader sees the message",
            ),
            ("", "first, and one careless turn spoils it for all. Choose people you trust, and be one."),
        )
    ):
        sheet.rich_text(left + 12, y + 38 + 20 * i, [("Bold", a, ACCENT), ("Body", b, INK)], 11.5)
    footer(sheet)
    sheet.canvas.showPage()


def ladder_page(sheet, readers):
    left, right = sheet.left, sheet.right
    keys = TEAM_KEYS[:readers]
    people = {2: "Three people", 3: "Four people"}[readers]
    rows = [("MESSAGE", MESSAGE + PADDING, "m")]
    for r in range(readers, 0, -1):
        rows += [
            ("KEY %d" % r, keys[r - 1], "k"),
            ("CODE" if r == 1 else "PASS ON", code_row(rows[-1][1], keys[r - 1]), "c" if r == 1 else "p"),
        ]
    back = rows[-1][1]  # check it the readers' way round
    for k in keys:
        back = decode_row(back, k)
    assert back == MESSAGE + PADDING
    sheet.title(
        "%s: a writer and %s readers" % (people, {2: "two", 3: "three"}[readers]),
        "Everyone is needed. The pretend keys are words so they are easy to check. Real ones are random.",
    )
    order = " then ".join("KEY %d" % r for r in range(readers, 0, -1))
    w = (right - left - 10) / 2
    for x, head, lines in (
        (
            left,
            "The writer works down",
            [
                "Fill the MESSAGE row. Put random letters after NNNN.",
                "Code all 40 boxes with " + order + ".",
                "Give only the CODE row to reader 1.",
            ],
        ),
        (
            left + w + 10,
            "The readers work up",
            [
                "Reader 1 reads CODE with KEY 1 and passes it on.",
                (
                    "Reader 2 reads that with KEY 2 and sees the message."
                    if readers == 2
                    else "Readers 2 and 3 do the same with KEY 2 and KEY 3."
                ),
                "Each reader crosses out all 40 key letters used.",
            ],
        ),
    ):
        sheet.box(x, 94, w, 66, 1, PALE, MID)
        sheet.text(x + 9, 111, head, "Heading", 13, ACCENT)
        sheet.limit = x + w - 3
        for i, t in enumerate(lines):
            sheet.text(x + 9, 126 + 13.5 * i, t, "Body", 10.9)
        sheet.limit = right
    top, label_width, gap = 182, 72, 7
    cell = (right - left - label_width - gap) / 10
    step = (sheet.height - 54 - top + 16) / 4
    row_height = (step - 17) / len(rows)
    for b in range(4):
        y = top + b * step
        for i, x in enumerate(columns(left + label_width, cell, gap)):
            n = b * 10 + i
            sheet.text(x + cell / 2, y - 3, str(n + 1), "Body", 8, MID, "center")
            for j, (_, letters, kind) in enumerate(rows):
                sheet.box(
                    x,
                    y + j * row_height,
                    cell,
                    row_height,
                    0.9,
                    PALE if kind == "k" or (kind == "m" and n >= 22) else None,
                )
                sheet.handwriting(
                    x + cell / 2,
                    y + (j + 0.5) * row_height + (6.5 if readers == 2 else 5.5),
                    letters[n],
                    20 if readers == 2 else 17,
                )
                if kind == "k":
                    sheet.line(
                        x + 8, y + (j + 1) * row_height - 3, x + cell - 8, y + j * row_height + 3, 1.1, PEN
                    )
        for j, (l, _, kind) in enumerate(rows):
            sheet.text(left, y + (j + 0.5) * row_height + 4, l, "Bold", 12, ACCENT if kind == "k" else INK)
    footer(
        sheet,
        "First box: %s."
        % ", then ".join(
            "%s with %s is %s" % (rows[2 * i][1][0], rows[2 * i + 1][1][0], rows[2 * i + 2][1][0])
            for i in range(readers)
        ),
    )
    sheet.canvas.showPage()


def table_page(sheet):
    left, right = sheet.left, sheet.right
    sheet.title("Code table", "No slider? This table gives the same answers.")
    sheet.box(left, 92, right - left, 62, 1, PALE, MID)
    sheet.rich_text(
        left + 10,
        109,
        [
            ("Bold", "To write: ", ACCENT),
            (
                "Body",
                "find the KEY letter down the left side. Go across to the MESSAGE letter's column. Copy that letter.",
                INK,
            ),
        ],
        11,
    )
    sheet.rich_text(
        left + 10,
        126,
        [
            ("Bold", "To read: ", ACCENT),
            (
                "Body",
                "find the KEY letter down the left side. Go across to the CODE letter. MESSAGE is at the top of its column.",
                INK,
            ),
        ],
        11,
    )
    sheet.rich_text(
        left + 10,
        143,
        [("Bold", "Check yourself: ", ACCENT), ("Body", "KEY P and MESSAGE M give CODE W.", INK)],
        11,
    )
    x0, y0 = left + 30, 196
    cell_width = (right - x0) / 26
    cell_height = 20.2
    sheet.text((x0 + right) / 2, y0 - 22, "MESSAGE LETTER", "Bold", 11, ACCENT, "center")
    sheet.canvas.saveState()
    sheet.canvas.translate(left + 6, sheet.height - (y0 + 13 * cell_height))
    sheet.canvas.rotate(90)
    sheet.canvas.setFont("Bold", 11)
    sheet.canvas.setFillColor(ACCENT)
    sheet.canvas.drawCentredString(0, 0, "KEY LETTER")
    sheet.canvas.restoreState()
    for i in range(26):
        sheet.text(x0 + (i + 0.5) * cell_width, y0 - 6, LETTERS[i], "Bold", 13, ACCENT, "center")
        sheet.text(x0 - 9, y0 + i * cell_height + 15, LETTERS[i], "Bold", 13, ACCENT, "center")
        for j in range(26):
            sheet.box(
                x0 + j * cell_width,
                y0 + i * cell_height,
                cell_width,
                cell_height,
                0.4,
                PALE if (i // 1) % 2 else None,
                MID,
            )
            sheet.text(
                x0 + (j + 0.5) * cell_width,
                y0 + i * cell_height + 14.5,
                encode(LETTERS[j], LETTERS[i]),
                "Body",
                12,
                align="center",
            )
        if i % 5 == 0 and i:
            sheet.line(x0 + i * cell_width, y0, x0 + i * cell_width, y0 + 26 * cell_height, 1.1, INK)
    sheet.box(x0, y0, 26 * cell_width, 26 * cell_height, 1.1)
    footer(sheet)
    sheet.canvas.showPage()


def random_page(sheet):
    left, right = sheet.left, sheet.right
    sheet.title(
        "Make your own key letters",
        "Let dice or cards choose. Letters you think up yourself are never truly random.",
    )
    sheet.text(left, 112, "With two dice of different colors (faster)", "Heading", 17, ACCENT)
    sheet.text(
        left,
        131,
        "Roll both. Find the first die on the left and the second die along the top. Write that letter on the key page.",
        "Body",
        12.5,
    )
    sheet.text(left, 147, "If you land on a dash, roll both dice again.", "Body", 12.5)
    x0, cell_width, cell_height, y0 = left + 120, 58, 33, 188
    sheet.text(x0 + 3 * cell_width, y0 - 22, "SECOND DIE", "Bold", 11.5, MID, "center")
    sheet.text(left, y0 + 3 * cell_height + 4, "FIRST DIE", "Bold", 11.5, MID)
    for i in range(6):
        sheet.text(x0 + (i + 0.5) * cell_width, y0 - 6, str(i + 1), "Bold", 15, ACCENT, "center")
        sheet.text(x0 - 14, y0 + (i + 0.5) * cell_height + 5, str(i + 1), "Bold", 15, ACCENT, "center")
        for j in range(6):
            q = i * 6 + j
            sheet.box(
                x0 + j * cell_width,
                y0 + i * cell_height,
                cell_width,
                cell_height,
                0.9,
                None if q < 26 else PALE,
            )
            sheet.text(
                x0 + (j + 0.5) * cell_width,
                y0 + i * cell_height + 23,
                LETTERS[q] if q < 26 else "\u2013",
                "Bold",
                19 if q < 26 else 14,
                INK if q < 26 else MID,
                "center",
            )
    y = 424
    sheet.text(left, y, "With a deck of cards", "Heading", 17, ACCENT)
    sheet.text(
        left,
        y + 19,
        "Take out the jokers. Shuffle well, turn over the top card and write down its letter. Then put the card",
        "Body",
        12.5,
    )
    sheet.text(
        left,
        y + 35,
        "back and shuffle again before the next one. The reshuffle is what keeps the letters random.",
        "Body",
        12.5,
    )
    x0, cell_height, y0 = left + 62, 34, y + 70
    cell_width = (right - x0) / 13
    for i, r in enumerate("A 2 3 4 5 6 7 8 9 10 J Q K".split()):
        sheet.text(x0 + (i + 0.5) * cell_width, y0 - 6, r, "Bold", 14, ACCENT, "center")
    for j, (suits, off) in enumerate((("\u2663 \u2665", 0), ("\u2660 \u2666", 13))):
        sheet.text(left, y0 + j * cell_height + 24, suits, "Suits", 18)
        for i in range(13):
            sheet.box(x0 + i * cell_width, y0 + j * cell_height, cell_width, cell_height)
            sheet.text(
                x0 + (i + 0.5) * cell_width,
                y0 + j * cell_height + 24,
                LETTERS[off + i],
                "Bold",
                19,
                align="center",
            )
    y = 588
    sheet.box(left, y, right - left, 134, 1.2, PALE, MID)
    sheet.text(left + 12, y + 23, "Good to know", "Heading", 15, ACCENT)
    for i, t in enumerate(
        [
            "Keep every letter just as it comes. Doubles such as TT are normal. Never change one to look more random.",
            "Make two copies that match exactly. Carbon paper helps. Read them to each other in private to check.",
            "Keep the filled page on paper. Do not photograph, scan or email it.",
            "If you use the app, you type key letters into your phone, so only use a phone you trust.",
            "Padding letters are made the same way, but do not come from the key page.",
        ]
    ):
        sheet.text(left + 12, y + 44 + 18 * i, t, "Body", 11.6)
    footer(sheet)
    sheet.canvas.showPage()


def steps_page(sheet):
    left, right = sheet.left, sheet.right
    sheet.title(
        "One or two people", "The same example as the app's Help page, step by step with pencil and paper."
    )

    def step(y, n, head, lines):
        sheet.text(left, y, str(n), "Heading", 20, ACCENT)
        sheet.text(left + 22, y, head, "Heading", 14.5, ACCENT)
        for i, t in enumerate(lines):
            sheet.text(left + 22, y + 17 + 15 * i, t, "Body", 12)

    step(
        110,
        1,
        "Write the message in letters only",
        [
            "The message is MEET AT 7:45 PM. X is a space. QJ means look down at the symbols until the next X.",
            "So 7:45 becomes QJ OYHK X, because 7 : 4 5 sit below O Y H K. X NNNN marks the end.",
        ],
    )
    symbol_rows(sheet, 150)
    cell_width = (right - left - 22) / 22
    for i, l in enumerate(MESSAGE):
        sheet.box(left + 22 + i * cell_width, 194, cell_width, 26)
        sheet.handwriting(left + 22 + (i + 0.5) * cell_width, 213, l, 19)
    step(
        246,
        2,
        "Copy a key letter above each message letter",
        ["The practice key is PRACTICEKEYLETTERSONLY. Take its letters in order, one for each box."],
    )
    step(
        296,
        3,
        "Work out each code letter",
        [
            "First box: the key letter is P and the message letter is M. Put the slider's KEY arrow under P on the",
            "top row. Find M to the right of it on the same row. The letter just below it is W. Write W in the CODE row.",
        ],
    )
    n = 27
    cell = (right - left) / n
    y = 346
    k = 1
    hit = 12 + 26 - 14
    sheet.box(left, y, right - left, 24, 1, PALE)
    for i in range(n):
        sheet.line(left + i * cell, y, left + i * cell, y + 24, 0.4, MID)
        sheet.text(left + (i + 0.5) * cell, y + 17, LETTERS[(14 + i) % 26], "Bold", 13, align="center")
    y2 = y + 27
    sheet.box(left + k * cell, y2, right - left - k * cell, 24, 1, white)
    sheet.text(left + (k + 0.5) * cell, y2 + 20, "KEY", "Bold", 7.5, ACCENT, "center")
    ax = left + (k + 0.5) * cell
    sheet.line(ax, y2 + 12, ax, y2 + 5, 1.6, ACCENT)
    p = sheet.canvas.beginPath()
    p.moveTo(ax, sheet.height - y2 - 1)
    p.lineTo(ax - 4, sheet.height - y2 - 7)
    p.lineTo(ax + 4, sheet.height - y2 - 7)
    p.close()
    sheet.canvas.setFillColor(ACCENT)
    sheet.canvas.drawPath(p, fill=1, stroke=0)
    for i in range(k + 1, n):
        sheet.line(left + i * cell, y2, left + i * cell, y2 + 24, 0.4, MID)
        sheet.text(left + (i + 0.5) * cell, y2 + 17, LETTERS[i - k - 1], "Bold", 13, align="center")
    assert LETTERS[(14 + hit) % 26] == "M" and LETTERS[hit - k - 1] == "W" == CODE[0]
    sheet.box(left + hit * cell, y - 2, cell, 55, 2.4, color=ACCENT)
    sheet.text(
        left + 22,
        416,
        "No slider? The code table in the blank sheets gives the same answer: row P, column M is W.",
        "Body",
        12,
    )
    step(
        446,
        4,
        "Cross out each key letter you used",
        ["Do it on this sheet and on the key page. A key letter is never used again."],
    )
    step(
        496,
        5,
        "Fill the rest of the sheet with padding",
        [
            "The message used 22 boxes. Roll dice for 18 random letters and write them straight into the CODE row.",
            "They have no key letters. They only hide how long the message is.",
        ],
    )
    step(
        562,
        6,
        "Send the code",
        ["Copy only the CODE rows, then destroy your message sheet. This is what a stranger could see:"],
    )
    full = CODE + PADDING
    for r in range(4):
        sheet.handwriting(
            left + 22 + 130 * r,
            606,
            full[r * 10 : r * 10 + 5] + " " + full[r * 10 + 5 : r * 10 + 10],
            18,
            "left",
        )
    step(
        640,
        7,
        "Read it back",
        [
            "The reader has the same key page. They fill in the CODE row and the same key letters.",
            "For W with key P they set the arrow to P again, find W on the slider, and read the letter above it: M.",
            "They stop at X NNNN, ignore the padding, and cross out the same 22 key letters on their copy.",
        ],
    )
    footer(sheet, "The next two pages show the finished sheets.")
    sheet.canvas.showPage()


def build(name, title, pages):
    canvas = Canvas(str(OUTPUT / name), pagesize=PAGE, invariant=1)
    canvas.setTitle(title)
    canvas.setAuthor("")
    sheet = Sheet(canvas)
    for draw, *arguments in pages:
        draw(sheet, *arguments)
    canvas.save()


if __name__ == "__main__":
    build(
        "blank-sheets.pdf",
        "One-time pad blank sheets",
        [(message_sheet,), (turn_sheet,), (key_page,), (table_page,), (random_page,)],
    )
    build(
        "worked-example.pdf",
        "One-time pad practice example by hand",
        [
            (who_page,),
            (steps_page,),
            (message_sheet, True),
            (key_page, True),
            (ladder_page, 2),
            (ladder_page, 3),
        ],
    )
