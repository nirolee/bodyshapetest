// 服裝為本站原創的示意圖，尺寸和比例不由照片或身體資料推算。
// SVG 內插值只接受固定選項、合法的六位色碼和各實例的前綴。
export function fashion(piece = 0, how = 'loose', options = {}) {
  if (![0, 1, 2].includes(piece)) piece = 0;
  const id = /^[a-z][a-z0-9-]*$/i.test(options.id || '') ? options.id : 'art';
  const { top = 'shirt', coat = '', shoe = 'flat', extras = false, guide = false } = options;
  const tint = (hex, w) => {
    const parts = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    return (
      '#' +
      parts
        .map((x) =>
          Math.round(x + (w >= 0 ? 255 - x : x) * w)
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')
    );
  };
  const custom = /^#[0-9a-f]{6}$/i.test(options.fabric || '') ? options.fabric : null,
    mens = !!options.mens;
  const bg = custom || ['#2b4960', '#343739', '#ab8460'][piece];
  const stroke = custom ? tint(bg, -0.38) : ['#102c3e', '#151c1c', '#694930'][piece];
  const light = custom ? tint(bg, 0.43) : ['#7790a2', '#777774', '#d6bc91'][piece];
  const thread = piece === 0 ? '#cba77d' : '#d0c7b8';
  const skin = '#bd7954',
    shade = '#914d34',
    hair = '#30231e';
  const shirt = top === 'shirt',
    tee = top === 'tee',
    open = how === 'open',
    full = how === 'full',
    half = how === 'half';
  const shirtColor = shirt && /^#[0-9a-f]{6}$/i.test(options.shirtColor || '') ? options.shirtColor : null;
  const fabric = shirtColor || (shirt ? '#eee7db' : tee ? '#faf7ef' : '#944936');
  const stitch = shirtColor ? tint(shirtColor, -0.36) : shirt ? '#9e998f' : tee ? '#bab2a4' : '#5d2219';
  const cuff = shirtColor ? tint(shirtColor, -0.09) : shirt ? '#e4d8c8' : tee ? '#f0ece1' : '#843a2c';
  const outside = how === 'loose' || open;
  const line = outside ? 230 : full ? 179 : half ? 182 : 193;
  const mark = open ? 184 : line;
  const grad = (name, start, end) =>
    '<linearGradient id="' +
    id +
    name +
    '" x1="0" y1="0" x2="1" y2=".32"><stop stop-color="' +
    start +
    '"/><stop offset=".56" stop-color="' +
    end +
    '"/><stop offset="1" stop-color="' +
    start +
    '"/></linearGradient>';
  const url = (name) => 'url(#' + id + name + ')';
  const mirrored = (s) => s + '<g transform="translate(216 0) scale(-1 1)">' + s + '</g>';
  const buttons = (x, ys, color = '#c5b095') =>
    ys
      .map(
        (y) =>
          '<circle cx="' + x + '" cy="' + y + '" r="1.5" fill="' + color + '" stroke="#60543e" stroke-width=".5"/>',
      )
      .join('');
  const svg = [];
  svg.push(
    '<svg xmlns="http://www.w3.org/2000/svg" width="216" height="456" viewBox="0 0 216 456" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><defs>' +
      grad('pants', bg, light) +
      grad('shirt', cuff, fabric) +
      grad('skin', '#ae694c', '#d6976b') +
      grad('coat', '#354c42', '#557363') +
      '</defs>',
  );
  svg.push('<ellipse cx="108" cy="438" rx="82" ry="6" fill="#604421" opacity=".12"/>');
  svg.push('<path fill="' + url('skin') + '" d="M67 362L68 423L84 425L95 362ZM128 357L135 426L151 422L152 359Z"/>');
  if (shoe === 'sneaker') {
    svg.push(
      mirrored(
        '<path d="M66 415Q76 422 86 417L89 433Q89 439 82 439H47Q41 432 53 428Z" fill="#fffdf8" stroke="#8b7c66"/><path d="M47 435H88M60 424L70 428M64 421L72 425M65 416L66 404H86L85 417Z" fill="#e8dfd4" stroke="#b7a58f"/>',
      ),
    );
  } else {
    svg.push(
      mirrored(
        '<path d="M68 418Q69 423 80 424L85 417Q90 423 89 433L86 438L75 438L75 435Q60 441 44 438Q39 435 49 431Z" fill="#272420"/><path d="M47 435Q62 435 80 431" stroke="#676058"/><path d="M61 427L71 430" stroke="#cea972" stroke-width="2.2"/>',
      ),
    );
  }
  if (mens) {
    svg.push(
      '<path d="M94 55L93 76L70 89L89 115H129L146 88L122 76L121 54Z" fill="' +
        url('skin') +
        '"/><path d="M94 58L94 70L108 80L121 74L121 59Z" fill="' +
        shade +
        '"/><path d="M85 41Q79 35 81 48L86 55L89 63L100 72Q108 76 115 72L125 62L129 54Q137 38 129 41L124 20L90 23Z" fill="' +
        url('skin') +
        '"/>',
    );
    svg.push(
      '<path fill="' +
        hair +
        '" d="M86 49L84 34Q74 18 94 17Q91 12 98 10Q106 8 107 12Q120 3 124 13Q137 13 132 24L130 43L126 48L123 29Q108 34 96 28L89 33L88 47Z"/><path d="M89 25Q107 31 124 21M91 20Q104 24 116 16" stroke="#71513c" stroke-width="1.2"/><path d="M92 42L101 43M112 43L121 42" stroke="#513527" stroke-width="2"/><path d="M94 47L99 47M114 47L119 47" stroke="#362418" stroke-width="1.7"/><path d="M107 48L105 55L109 56M102 62Q107 64 112 62" stroke="#7a402b" stroke-width="1.4"/><path d="M89 56L101 68Q107 70 113 68L126 55L122 64L114 72Q106 76 99 72L91 65Z" fill="#694031" opacity=".77"/>',
    );
  } else {
    svg.push(
      '<path d="M93 24C68 31 82 57 76 69Q80 86 95 88L139 90Q132 79 137 66Q144 47 127 26Q109 8 93 24Z" fill="' +
        hair +
        '"/><path d="M112 24Q135 14 132 36Q140 41 136 53Q133 31 112 24" fill="#523729"/><ellipse cx="122" cy="19" rx="15" ry="13" fill="#38221b"/><path d="M114 12Q126 6 131 22M105 20Q121 21 129 30" stroke="#67422c" stroke-width="1.4"/>',
    );
    svg.push(
      '<path d="M96 58L95 76L71 88L89 123L126 115L146 88L120 77L118 54Z" fill="' +
        url('skin') +
        '"/><path fill="' +
        shade +
        '" d="M96 64V76L111 82L119 72L118 58Z"/><path fill="' +
        url('skin') +
        '" d="M87 45Q81 40 82 49L87 55C88 67 98 73 105 73Q120 69 125 55Q132 47 130 43L125 46L121 24L96 25Z"/><path fill="' +
        hair +
        '" d="M86 49Q78 25 95 21Q113 12 124 28Q132 35 125 51L121 44Q109 38 106 28Q99 43 86 45Z"/><path d="M106 26Q113 40 123 42M99 29Q95 39 84 41" stroke="#70452d"/><path d="M92 47Q98 44 101 46M109 46Q116 44 119 47" stroke="#603c2d" stroke-width="1.3"/><path d="M94 50Q98 51 101 50M110 50Q114 51 117 50" stroke="#392722" stroke-width="1.4"/><path d="M105 51L103 57L106 58" stroke="#87452f"/><path d="M100 62Q105 65 111 62" stroke="#8c392d" stroke-width="1.5"/><g stroke-width="1.9" stroke="#d8ab59"><ellipse cx="85" cy="56" rx="3" ry="6"/><ellipse cx="126" cy="56" rx="3" ry="6"/></g>',
    );
  }
  svg.push(
    mirrored(
      '<path d="M62 103Q50 122 47 160L42 217L36 234L40 249L45 252L48 248L46 236L52 226L55 198L66 148Z" fill="' +
        url('skin') +
        '"/><path d="M44 233L42 245M40 238L41 248" stroke="' +
        shade +
        '" stroke-width=".9"/>',
    ),
  );
  if (mens)
    svg.push(
      '<path d="M42 211L52 213" stroke="#573527" stroke-width="5"/><circle cx="47" cy="212" r="4.2" fill="#263d41" stroke="#e1b473"/>',
    );
  else svg.push('<path d="M41 209L53 211M41 211L53 213" stroke="#b88b43" stroke-width="1.7"/>');
  if (piece === 2 && !mens) {
    svg.push(
      '<path d="M75 177Q70 184 63 215L40 378Q107 397 173 378L155 216Q151 193 141 177Z" fill="' +
        bg +
        '"/><path d="M78 188Q78 287 58 382L85 387L96 189ZM140 198L161 380L147 384Z" fill="' +
        light +
        '" opacity=".45"/><path d="M92 196L71 379M128 194L147 379M110 191L108 382M43 375Q104 391 171 375" stroke="' +
        stroke +
        '" opacity=".55"/><path d="M109 186L106 385" stroke="' +
        thread +
        '" opacity=".8"/>' +
        buttons(107, [212, 237, 262, 287, 312, 337, 362], '#866342'),
    );
  } else {
    let wide = piece === 1;
    let leg = wide
      ? 'M75 178Q60 192 58 234L40 412Q67 419 99 413L108 242L111 178Z'
      : 'M75 178Q60 198 60 226L63 299L58 404Q75 409 93 405L99 321L108 243L111 178Z';
    svg.push(mirrored('<path d="' + leg + '" fill="' + bg + '"/>'));
    if (wide) {
      svg.push(
        mirrored(
          '<path d="M83 190L58 413L75 414L91 200Z" fill="' +
            (custom ? tint(bg, 0.28) : '#717172') +
            '" opacity=".35"/><path d="M86 192Q72 313 69 405M74 189Q72 211 58 224M45 409Q69 414 97 410" stroke="' +
            stroke +
            '"/><path d="M96 206L96 406L103 286" fill="' +
            stroke +
            '" opacity=".45"/>',
        ),
      );
    } else {
      svg.push(
        mirrored(
          '<path d="M72 190Q65 245 71 307L64 401L76 403L89 294L97 196Z" fill="' +
            light +
            '" opacity=".23"/><path d="M69 198Q60 241 67 299L61 395M104 241L94 333L90 398" stroke="' +
            stroke +
            '" stroke-width="1.6"/><path d="M68 193Q88 218 99 194M67 202L80 227M67 288L83 295M63 322L76 313M63 378L81 387" stroke="' +
            light +
            '" stroke-width="1.5" opacity=".35"/><path d="M58 398L93 400L93 407L58 405Z" fill="' +
            (custom ? tint(bg, 0.14) : '#506477') +
            '"/><path d="M59 398L92 400M73 187Q74 205 61 207" stroke="' +
            thread +
            '" stroke-width=".95"/><circle cx="73" cy="191" r="1.35" fill="#ba9c5d"/>',
        ),
      );
    }
    svg.push(
      '<path d="M106 189L108 239M112 193L113 224Q112 230 108 230" stroke="' +
        stroke +
        '"/><path d="M105 192L106 223" stroke="' +
        thread +
        '" stroke-width=".8"/>',
    );
  }
  svg.push(
    '<path d="M74 177Q103 180 142 177L146 189Q106 192 70 189Z" fill="' +
      (extras ? '#624128' : bg) +
      '" stroke="' +
      stroke +
      '"/><path d="M73 186Q105 189 143 186" stroke="' +
      thread +
      '" stroke-width=".65"/><path d="M88 177V190M128 177V190" stroke="' +
      stroke +
      '" stroke-width="4"/><rect x="102" y="179" width="12" height="8" rx="1" fill="' +
      (extras ? '#745439' : bg) +
      '" stroke="#d3b076" stroke-width="' +
      (extras ? 2 : 1) +
      '"/>',
  );
  if (open) {
    svg.push(
      '<path d="M92 80Q105 101 121 80L142 104L138 143L141 177Q106 183 75 177L73 117Z" fill="#fffbf4"/><path d="M87 107Q108 120 128 106M86 163L104 170L95 175M117 169L131 159" stroke="#d3c9b9" stroke-width="1.5"/><path d="M93 78Q105 100 122 78" stroke="#eae0d3" stroke-width="4"/>',
    );
  }

  let hemShape = outside
    ? 'L165 217Q151 233 109 231Q80 234 51 217L58 174'
    : full
      ? 'L149 164L143 174L141 178Q108 182 74 178L65 169L69 154'
      : half
        ? 'L157 202Q132 207 117 188L110 180Q99 181 97 186Q80 201 56 202L62 170'
        : 'L153 190Q104 198 61 190L64 166';
  if (coat !== 'jacket' && tee && options.baseLayer) {
    svg.push(
      mirrored(
        '<path d="M75 87L61 88Q52 91 49 112L65 120L73 110Z" fill="' +
          fabric +
          '" stroke="' +
          stitch +
          '" stroke-width=".8"/>',
      ),
    );
  } else if (coat !== 'jacket' && tee) {
    svg.push(
      mirrored(
        '<path d="M75 87L59 87Q44 90 38 138L60 145L72 122Z" fill="' +
          fabric +
          '" stroke="' +
          stitch +
          '" stroke-width=".8"/><path d="M40 134L62 141M49 119L57 128" stroke="' +
          stitch +
          '"/>',
      ),
    );
  } else if (coat !== 'jacket') {
    svg.push(
      mirrored(
        '<path d="M67 86Q50 86 46 106L36 149L41 170L62 174L68 151L72 101Z" fill="' +
          cuff +
          '" stroke="' +
          stitch +
          '" stroke-width=".8"/><path d="M47 105Q55 116 54 140L41 152L56 154L41 159L59 164M61 111L49 147" stroke="' +
          stitch +
          '" stroke-width="1" opacity=".6"/><path d="M37 158L62 163L64 175L39 170Z" fill="' +
          fabric +
          '" stroke="' +
          stitch +
          '"/><path d="M39 164L62 168" stroke="' +
          stitch +
          '" stroke-width=".75"/>',
      ),
    );
  }
  if (open) {
    svg.push(
      mirrored(
        '<path d="M91 78L63 86Q57 89 66 137L48 219Q71 230 86 230L93 165L88 125Z" fill="' +
          url('shirt') +
          '" stroke="' +
          stitch +
          '" stroke-width=".9"/><path d="M73 129L58 212M85 120L82 229M64 212L78 179" stroke="' +
          stitch +
          '" stroke-width=".9"/><path d="M95 76L79 82L89 109L98 94Z" fill="' +
          cuff +
          '" stroke="' +
          stitch +
          '"/>',
      ) + buttons(86, [145, 164, 184, 204]),
    );
  } else {
    svg.push(
      '<path d="M93 78L66 86Q57 87 60 105Q64 119 65 139L' +
        (outside ? '60' : '67') +
        ' 157L' +
        (outside ? '58' : '66') +
        ' 171" stroke="' +
        stitch +
        '"/>',
    );
    svg.push(
      '<path d="M93 78L67 86Q56 89 60 108L65 139L' +
        (outside ? '58' : '69') +
        ' 156L' +
        (outside ? '58' : '66') +
        ' 170L' +
        (outside ? '54' : '69') +
        ' 180L107 173L' +
        (outside ? '162' : '146') +
        ' 180L' +
        (outside ? '158' : '146') +
        ' 151L152 132L157 98Q159 87 148 85L122 78Q108 ' +
        (shirt ? 153 : 104) +
        ' 93 78Z" fill="' +
        url('shirt') +
        '"/>',
    );
    svg.push(
      '<path d="M66 98L64 138L' +
        (outside ? '58' : '68') +
        ' 156L' +
        (outside ? '56' : '67') +
        ' 157L108 151L' +
        (outside ? '157' : '147') +
        ' 152L154 118L153 144' +
        hemShape +
        'L64 136Z" fill="' +
        url('shirt') +
        '"/>',
    );
    svg.push(
      '<path d="M61 96L65 133L60 150M154 97L151 134L156 149M68 125L89 139L76 137M148 127L129 148M79 151L96 159M143 141L128 158" stroke="' +
        stitch +
        '" stroke-width="1" opacity=".56"/>',
    );
    svg.push('<path d="M153 144' + hemShape + '" stroke="' + stitch + '" stroke-width="1"/>');
    if (half || full)
      svg.push(
        '<path d="M79 172L103 178L96 163M134 153L113 177L140 167" stroke="' + stitch + '" stroke-width="1.2"/>',
      );
    if (outside)
      svg.push('<path d="M75 154L65 211L78 188M128 197L146 159L149 215" stroke="' + stitch + '" opacity=".55"/>');
    if (shirt) {
      svg.push(
        '<path d="M94 75L108 112L121 75L128 80L108 120L87 81Z" fill="' +
          skin +
          '"/><path d="M94 74L80 83L89 106L96 95L108 116ZM121 74L136 82L126 108L118 96L108 116Z" fill="#faf3e9" stroke="' +
          stitch +
          '"/><path d="M105 116L106 ' +
          (line - 1) +
          'M111 115L110 ' +
          (line - 1) +
          '" stroke="' +
          stitch +
          '" stroke-width=".65"/>' +
          buttons(
            108,
            [125, 143, 161, 180, 199, 218].filter((v) => v < line - 3),
            '#fff',
          ) +
          '<path d="M120 119H142V138L132 144L120 139Z" stroke="' +
          stitch +
          '" stroke-width=".85"/><path d="M120 122H142" stroke="' +
          stitch +
          '" stroke-width=".7"/>',
      );
    } else if (tee) {
      svg.push('<path d="M90 79Q106 109 124 79" stroke="#cec4b5" stroke-width="3"/>');
    } else {
      svg.push(
        '<path d="M90 80Q108 92 124 79L122 72Q110 75 94 73Z" fill="#823a2b"/><path d="M69 97L82 160M87 110L91 155M143 104L136 156M130 92L122 152" stroke="#cb7d69" opacity=".55" stroke-width="1"/>',
      );
    }
  }
  if (coat === 'jacket') {
    svg.push(
      mirrored(
        '<path d="M95 77L62 83Q51 84 47 98L33 199L52 206L64 147L53 225Q82 232 96 222L102 178Z" fill="' +
          url('coat') +
          '" stroke="#273d32"/><path d="M88 78L77 97L84 103L77 109L102 161L94 76Z" fill="#496250" stroke="#22372c"/><path d="M64 193L87 189L88 196L63 200Z" fill="#365041" stroke="#22372c"/><path d="M55 161L57 113L62 144M35 192L53 199" stroke="#769082"/>',
      ) + buttons(99, [165, 187], '#bc9e6a'),
    );
  } else if (coat === 'scarf') {
    svg.push(
      '<path d="M88 79Q109 98 127 79L124 91L99 100L86 92Z" fill="#a54d30"/><path d="M94 97L78 132L97 116L105 99L107 127L113 113L104 93Z" fill="#b45737" stroke="#83351d"/><path d="M87 84L103 95L125 86M97 102L87 120" stroke="#f8d6ad" stroke-width="2"/>',
    );
  }
  if (extras && options.handheld) {
    svg.push(
      '<path d="M157 250L186 250L186 285L140 285L140 250Z" fill="#74432b" stroke="#47291b"/><path d="M148 253V243Q151 233 158 236L167 242L169 252" stroke="#4e2a17" stroke-width="3"/><path d="M142 257L182 257L182 280L142 280Z" fill="#8d5332"/><path d="M144 260H180" stroke="#ba8463"/><path d="M157 239L162 244L165 236" stroke="#bb7950" stroke-width="4"/><rect x="156" y="258" width="7" height="3" rx="1" fill="#c19865"/>',
    );
  } else if (extras) {
    svg.push(
      '<path d="M145 87Q168 104 161 205" stroke="#633920" stroke-width="4"/><path d="M146 191L175 192L180 244Q156 254 138 246Z" fill="#733e26" stroke="#4e2716"/><path d="M147 195L171 196L173 237Q158 243 143 239Z" fill="#9d5736" stroke="#b97351"/><path d="M150 197V183Q158 169 168 184V199" stroke="#472215" stroke-width="3"/><circle cx="158" cy="203" r="2.5" fill="#dfb164"/>',
    );
  }
  if (mens) {
    svg.splice(1, 0, '<g transform="translate(-11.88 0) scale(1.11 1)">');
    svg.push('</g>');
  }
  if (guide)
    svg.push(
      '<g class="guides"><path d="M9 ' +
        mark +
        'H207" stroke="#fff7ed" stroke-width="3.2" opacity=".9"/><path d="M9 ' +
        mark +
        'H207" stroke="#b8472c" stroke-width="2" stroke-dasharray="5 5"/><circle cx="9" cy="' +
        mark +
        '" r="4" fill="#b8472c"/><circle cx="207" cy="' +
        mark +
        '" r="4" fill="#b8472c"/></g>',
    );
  return svg.join('') + '</svg>';
}
