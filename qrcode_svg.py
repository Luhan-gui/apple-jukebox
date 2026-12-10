#   Fichier : qrcode_svg.py
#   Description : Générateur léger de QR Code SVG (ISO/IEC 18004, mode Byte, ECC M) sans dépendance externe
#   Auteur : GUIGGIA--MILON Luhan

from xml.sax.saxutils import escape

# --- TABLES GF(256) POUR REED-SOLOMON (polynôme primitif 0x11D) ---
_GF_EXP = [0] * 512
_GF_LOG = [0] * 256
_x = 1
for _i in range(255):
    _GF_EXP[_i] = _x
    _GF_LOG[_x] = _i
    _x <<= 1
    if _x & 0x100:
        _x ^= 0x11D
for _i in range(255, 512):
    _GF_EXP[_i] = _GF_EXP[_i - 255]


def _gf_mul(a: int, b: int) -> int:
    if a == 0 or b == 0:
        return 0
    return _GF_EXP[_GF_LOG[a] + _GF_LOG[b]]


def _rs_generator_poly(degree: int) -> list[int]:
    poly = [1]
    for i in range(degree):
        next_poly = [0] * (len(poly) + 1)
        factor = _GF_EXP[i]
        for j, coeff in enumerate(poly):
            next_poly[j] ^= coeff
            next_poly[j + 1] ^= _gf_mul(coeff, factor)
        poly = next_poly
    return poly


def _rs_remainder(data: list[int], ec_len: int) -> list[int]:
    gen = _rs_generator_poly(ec_len)
    rem = list(data) + [0] * ec_len
    for i in range(len(data)):
        coef = rem[i]
        if coef != 0:
            for j in range(1, len(gen)):
                rem[i + j] ^= _gf_mul(gen[j], coef)
    return rem[len(data):]


# Versions 1..10 (ECC Level M): (total_data_cw, ec_per_block, [(num_blocks, data_cw_per_block), ...])
_VERSION_SPECS_M = {
    1: (16, 10, [(1, 16)]),
    2: (28, 16, [(1, 28)]),
    3: (44, 26, [(1, 44)]),
    4: (64, 18, [(2, 32)]),
    5: (86, 24, [(2, 43)]),
    6: (108, 16, [(4, 27)]),
    7: (124, 18, [(4, 31)]),
    8: (154, 22, [(2, 38), (2, 39)]),
    9: (182, 22, [(3, 36), (2, 37)]),
    10: (216, 26, [(4, 43), (1, 44)]),
}

_ALIGNMENT_CENTERS = {
    1: [],
    2: [6, 18],
    3: [6, 22],
    4: [6, 26],
    5: [6, 30],
    6: [6, 34],
    7: [6, 22, 38],
    8: [6, 24, 42],
    9: [6, 26, 46],
    10: [6, 28, 50],
}

_MASK_FUNCS = [
    lambda r, c: (r + c) % 2 == 0,
    lambda r, c: r % 2 == 0,
    lambda r, c: c % 3 == 0,
    lambda r, c: (r + c) % 3 == 0,
    lambda r, c: ((r // 2) + (c // 3)) % 2 == 0,
    lambda r, c: ((r * c) % 2 + (r * c) % 3) == 0,
    lambda r, c: (((r * c) % 2 + (r * c) % 3) % 2) == 0,
    lambda r, c: (((r + c) % 2 + (r * c) % 3) % 2) == 0,
]


def _select_version(byte_len: int) -> int:
    for version, (data_cw, _, _) in _VERSION_SPECS_M.items():
        count_bits = 8 if version <= 9 else 16
        needed_bits = 4 + count_bits + byte_len * 8
        if needed_bits <= data_cw * 8:
            return version
    raise ValueError("Payload too long for QR versions 1..10")


def _encode_data_codewords(payload: bytes, version: int) -> list[int]:
    data_cw = _VERSION_SPECS_M[version][0]
    bits: list[int] = []

    def append_bits(val: int, length: int) -> None:
        for shift in range(length - 1, -1, -1):
            bits.append((val >> shift) & 1)

    # Mode Byte (0100)
    append_bits(0b0100, 4)
    count_bits = 8 if version <= 9 else 16
    append_bits(len(payload), count_bits)
    for b in payload:
        append_bits(b, 8)

    capacity_bits = data_cw * 8
    terminator_len = min(4, capacity_bits - len(bits))
    append_bits(0, terminator_len)

    while len(bits) % 8 != 0:
        bits.append(0)

    codewords = []
    for i in range(0, len(bits), 8):
        byte_val = 0
        for bit in bits[i:i + 8]:
            byte_val = (byte_val << 1) | bit
        codewords.append(byte_val)

    pad_bytes = (0xEC, 0x11)
    pad_idx = 0
    while len(codewords) < data_cw:
        codewords.append(pad_bytes[pad_idx])
        pad_idx ^= 1

    return codewords


def _interleave_blocks(data_codewords: list[int], version: int) -> list[int]:
    _, ec_len, groups = _VERSION_SPECS_M[version]
    data_blocks = []
    ec_blocks = []
    offset = 0

    for num_blocks, block_data_len in groups:
        for _ in range(num_blocks):
            block = data_codewords[offset:offset + block_data_len]
            offset += block_data_len
            data_blocks.append(block)
            ec_blocks.append(_rs_remainder(block, ec_len))

    result = []
    max_data_len = max(len(b) for b in data_blocks)
    for i in range(max_data_len):
        for block in data_blocks:
            if i < len(block):
                result.append(block[i])
    for i in range(ec_len):
        for block in ec_blocks:
            result.append(block[i])

    return result


def _format_bits(mask: int) -> int:
    # ECC Level M = 00
    data = (0b00 << 3) | mask
    rem = data << 10
    for shift in range(14, 9, -1):
        if rem & (1 << shift):
            rem ^= 0x537 << (shift - 10)
    return ((data << 10) | rem) ^ 0x5412


def _version_bits(version: int) -> int:
    rem = version << 12
    for shift in range(17, 11, -1):
        if rem & (1 << shift):
            rem ^= 0x1F25 << (shift - 12)
    return (version << 12) | rem


def _build_base_matrix(version: int):
    size = version * 4 + 17
    matrix = [[False] * size for _ in range(size)]
    is_func = [[False] * size for _ in range(size)]

    def set_func(r: int, c: int, val: bool) -> None:
        if 0 <= r < size and 0 <= c < size:
            matrix[r][c] = val
            is_func[r][c] = True

    # Finder patterns + separators
    for top, left in ((0, 0), (0, size - 7), (size - 7, 0)):
        for dr in range(-1, 8):
            for dc in range(-1, 8):
                r, c = top + dr, left + dc
                if 0 <= r < size and 0 <= c < size:
                    in_finder = 0 <= dr <= 6 and 0 <= dc <= 6
                    is_dark = in_finder and (
                        dr in (0, 6) or dc in (0, 6) or (2 <= dr <= 4 and 2 <= dc <= 4)
                    )
                    set_func(r, c, is_dark)

    # Alignment patterns
    centers = _ALIGNMENT_CENTERS[version]
    for r_center in centers:
        for c_center in centers:
            if is_func[r_center][c_center]:
                continue
            for dr in range(-2, 3):
                for dc in range(-2, 3):
                    is_dark = max(abs(dr), abs(dc)) != 1
                    set_func(r_center + dr, c_center + dc, is_dark)

    # Timing patterns
    for i in range(8, size - 8):
        val = (i % 2) == 0
        if not is_func[6][i]:
            set_func(6, i, val)
        if not is_func[i][6]:
            set_func(i, 6, val)

    # Reserve format info modules
    for i in range(9):
        if not is_func[8][i]:
            set_func(8, i, False)
        if not is_func[i][8]:
            set_func(i, 8, False)
    for i in range(8):
        set_func(8, size - 1 - i, False)
    for i in range(7):
        set_func(size - 1 - i, 8, False)

    # Dark module (always dark at (4 * version + 9, 8) == (size - 8, 8))
    set_func(4 * version + 9, 8, True)

    # Version info (V7+)
    if version >= 7:
        vbits = _version_bits(version)
        for i in range(18):
            bit = bool((vbits >> i) & 1)
            a = size - 11 + (i % 3)
            b = i // 3
            set_func(a, b, bit)
            set_func(b, a, bit)

    return matrix, is_func


def _place_data(matrix, is_func, codewords: list[int]) -> None:
    size = len(matrix)
    bit_stream = []
    for cw in codewords:
        for shift in range(7, -1, -1):
            bit_stream.append(bool((cw >> shift) & 1))

    bit_idx = 0
    col = size - 1
    upward = True

    while col > 0:
        if col == 6:
            col -= 1
        rows = range(size - 1, -1, -1) if upward else range(size)
        for r in rows:
            for dc in (0, -1):
                c = col + dc
                if not is_func[r][c]:
                    matrix[r][c] = bit_stream[bit_idx] if bit_idx < len(bit_stream) else False
                    bit_idx += 1
        col -= 2
        upward = not upward


def _apply_format_info(matrix, mask: int) -> None:
    size = len(matrix)
    fbits = _format_bits(mask)

    # Around top-left finder
    for i in range(6):
        matrix[8][i] = bool((fbits >> (14 - i)) & 1)
    matrix[8][7] = bool((fbits >> 8) & 1)
    matrix[8][8] = bool((fbits >> 7) & 1)
    matrix[7][8] = bool((fbits >> 6) & 1)
    for i in range(6):
        matrix[5 - i][8] = bool((fbits >> (5 - i)) & 1)

    # Bottom-left & top-right
    for i in range(7):
        matrix[size - 1 - i][8] = bool((fbits >> (14 - i)) & 1)
    for i in range(8):
        matrix[8][size - 8 + i] = bool((fbits >> (7 - i)) & 1)


def _penalty_score(matrix) -> int:
    size = len(matrix)
    score = 0

    # Rule 1: Adjacent modules in row/column in same color
    for line in matrix:
        run_color = line[0]
        run_len = 1
        for cell in line[1:]:
            if cell == run_color:
                run_len += 1
            else:
                if run_len >= 5:
                    score += 3 + (run_len - 5)
                run_color = cell
                run_len = 1
        if run_len >= 5:
            score += 3 + (run_len - 5)

    for c in range(size):
        run_color = matrix[0][c]
        run_len = 1
        for r in range(1, size):
            cell = matrix[r][c]
            if cell == run_color:
                run_len += 1
            else:
                if run_len >= 5:
                    score += 3 + (run_len - 5)
                run_color = cell
                run_len = 1
        if run_len >= 5:
            score += 3 + (run_len - 5)

    # Rule 2: 2x2 blocks of same color
    for r in range(size - 1):
        for c in range(size - 1):
            val = matrix[r][c]
            if val == matrix[r][c + 1] == matrix[r + 1][c] == matrix[r + 1][c + 1]:
                score += 3

    # Rule 3: Finder-like patterns
    pat1 = [True, False, True, True, True, False, True, False, False, False, False]
    pat2 = [False, False, False, False, True, False, True, True, True, False, True]
    for r in range(size):
        row = matrix[r]
        for c in range(size - 10):
            seg = row[c:c + 11]
            if seg == pat1 or seg == pat2:
                score += 40
    for c in range(size):
        col = [matrix[r][c] for r in range(size)]
        for r in range(size - 10):
            seg = col[r:r + 11]
            if seg == pat1 or seg == pat2:
                score += 40

    # Rule 4: Balance of dark modules
    dark = sum(1 for row in matrix for cell in row if cell)
    total = size * size
    ratio_diff = abs(dark * 100 - total * 50) // (total * 5)
    score += ratio_diff * 10

    return score


def generate_qr_matrix(text: str) -> list[list[bool]]:
    payload = text.encode('utf-8')
    version = _select_version(len(payload))
    data_cw = _encode_data_codewords(payload, version)
    final_cw = _interleave_blocks(data_cw, version)

    base_matrix, is_func = _build_base_matrix(version)
    _place_data(base_matrix, is_func, final_cw)

    size = len(base_matrix)
    best_matrix = None
    best_score = None

    for mask_id, mask_fn in enumerate(_MASK_FUNCS):
        candidate = [row[:] for row in base_matrix]
        for r in range(size):
            for c in range(size):
                if not is_func[r][c] and mask_fn(r, c):
                    candidate[r][c] = not candidate[r][c]
        _apply_format_info(candidate, mask_id)
        score = _penalty_score(candidate)
        if best_score is None or score < best_score:
            best_score = score
            best_matrix = candidate

    return best_matrix


def generate_qr_svg(text: str, border: int = 4) -> str:
    matrix = generate_qr_matrix(text)
    size = len(matrix)
    total = size + border * 2

    parts = []
    for r, row in enumerate(matrix):
        y = r + border
        c = 0
        while c < size:
            if row[c]:
                start = c
                while c < size and row[c]:
                    c += 1
                width = c - start
                parts.append(f"M{start + border} {y}h{width}v1h-{width}z")
            else:
                c += 1

    path_data = "".join(parts)
    safe_label = escape(f"QR Code: {text}")
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {total} {total}" '
        f'role="img" aria-label="{safe_label}" shape-rendering="crispEdges">'
        f'<rect width="{total}" height="{total}" fill="#ffffff"/>'
        f'<path d="{path_data}" fill="#000000"/>'
        f'</svg>'
    )
