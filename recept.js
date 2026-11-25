const eetlepel = 15*10**-3;
const theelepel = 5*10**-3;
const origneel_aantal_personen = Number.parseInt(document.querySelector('meta[name="origineel-aantal-personen"]').content);

function update_aantal() {
    const aantal_personen = Number.parseInt(document.getElementById('aantal-personen').value);
    for ( const elem of document.querySelectorAll('.aantal-personen') ) {
        elem.textContent = aantal_personen;
    }

    for ( const elem of document.querySelectorAll('.hoeveelheid') ) {
        let {waarde, eenheid} = eenheid_naar_metrisch(elem);
        waarde = waarde / origneel_aantal_personen * aantal_personen;
        
        elem.textContent = maak_eenheid_leesbaar(waarde, eenheid);
    }
}

/**
 * 
 * @param {Element} elem 
 * @returns {object}
 */
function eenheid_naar_metrisch( elem ) {
    let str_waarde = elem.getAttribute('data-waarde');
    let waarde;
    str_waarde = str_waarde.replace('¼', '.25')
        .replace('½', '.5')
        .replace('¾', '.75')
        .replace('⅐', '1/7')
        .replace('⅑', '1/9')
        .replace('⅒', '.1')
        .replace('⅓', '1/3')
        .replace('⅔', '2/3')
        .replace('⅕', '.2')
        .replace('⅖', '.4')
        .replace('⅗', '.6')
        .replace('⅘', '.8')
        .replace('⅙', '1/6')
        .replace('⅚', '5/6')
        .replace('⅛', '.125')
        .replace('⅜', '.375')
        .replace('⅝', '.625')
        .replace('⅞', '.875');
    if ( str_waarde.match(/^([0-9]*[.])?[0-9]+$/) != null ) {
        waarde = Number.parseFloat(str_waarde);
    } else {
        let [teller, noemer] = str_waarde.split('/');
        teller = Number.parseFloat(teller);
        noemer = Number.parseFloat(noemer);
        waarde = teller / noemer;
    }

    let eenheid = elem.getAttribute('data-eenheid');
    if ( eenheid == 'druppels' ) {
        waarde *= .05*10**-3;
        eenheid = 'l';
    }
    if ( eenheid == 'dessertlepel' ) {
        waarde = 10*10**-3;
        eenheid = 'l';
    }
    if ( eenheid == 'borrelglas' ) {
        waarde = 37.5*10**-3;
        eenheid = 'l';
    }
    if ( eenheid == 'sherryglas' ) {
        waarde = 80*10**-3;
        eenheid = 'l';
    }
    if ( eenheid == 'wijnglas' ) {
        waarde = 130*10**-3;
        eenheid = 'l';
    }
    if ( eenheid == 'kopje' ) {
        waarde = 150*10**-3;
        eenheid = 'l';
    }
    if ( eenheid == 'mespunt' ) {
        waarde = 1;
        eenheid = 'g';
    }
    if ( eenheid == 'snufje' || eenheid == 'snuf' ) {
        waarde = 0.35;
        eenheid = 'g';
    }
    if ( eenheid == 'ml' ) {
        waarde *= 10**-3;
        eenheid = 'l';
    }
    if ( eenheid == 'kg' || eenheid == 'kilo' ) {
        waarde *= 10**3;
        eenheid = 'g';
    }
    if ( eenheid == 'cups' ) {
        waarde *= .236588237;
        eenheid = 'l';
    }
    if ( eenheid == 'ounces' ) {
        waarde *= 28.3495231;
        eenheid = 'g';
    }
    if ( eenheid == 'eetlepels' || eenheid == 'el' ) {
        waarde *= .015;
        eenheid = 'l';
    }
    if ( eenheid == 'theelepels' || eenheid == 'tl' ) {
        waarde *= .005;
        eenheid = 'l';
    }
    if ( eenheid == 'mespunt' ) {
        waarde = 1;
        eenheid = 'g';
    }
    return {
        waarde: waarde,
        eenheid: eenheid
    };
}

function maak_eenheid_leesbaar(waarde, eenheid) {
    eenheid ??= '';
    if ( eenheid == 'l' ) {
        const aantal_achtsten = Math.round(waarde/(theelepel/8));
        const aantal_kwarten = Math.round(waarde/(theelepel/4));
        const aantal_halven = Math.round(waarde/(theelepel/2));
        const aantal_tl = Math.round(waarde/(theelepel));
        const aantal_el = Math.round(waarde/eetlepel);
        if ( aantal_achtsten == 1 ) {
            return '⅛ theelepel';
        }
        else if ( aantal_achtsten == 3 ) {
            return `${waarde} ⅛ theelepels`;
        }
        else if ( aantal_kwarten == 1 ) {
            return '1 kwart theelepel';
        }
        else if ( aantal_kwarten == 3 ) {
            return `${aantal_kwarten} kwart theelepels`;
        }
        else if ( aantal_halven == 1 ) {
            return '1 halve theelepel';
        }
        else if ( aantal_halven == 3 ) {
            return `${aantal_halven} halve theelepels`;
        }
        else if ( aantal_tl == 1 ) {
            return '1 theelepel';
        }
        else if ( [1, 2, 4, 5].includes(aantal_tl) ) {
            return `${aantal_tl} theelepels`;
        }
        else if ( aantal_el == 1 ) {
            return '1 eetlepel';
        }
        else if ( aantal_el < 4 ) {
            return `${aantal_el} eetlepels`;
        }
        else if ( waarde < 1 ) {
            waarde = Math.round(waarde * 10**2) * 10;
            eenheid = `m${eenheid}`;
        }
        waarde = Number.parseFloat(waarde.toPrecision(2));
    }
    else if ( eenheid == 'g' ) {
        if ( waarde >= 1000 ) {
            waarde /= 1000;
            eenheid = 'kg';
        }
        if ( waarde < 10 ) {
            waarde = Math.round(waarde*2) / 2;
        }
        else if ( waarde < 100 ) {
            waarde = Math.round(waarde);
        }
        else {
            waarde = Math.round(waarde/5) * 5;
        }
        // if ( waarde < 100 ) {
        //     waarde = Number.parseFloat(waarde.toPrecision(2));
        // } else {
        //     waarde = Number.parseFloat(waarde.toPrecision(3));
        // }
    }
    else {
        waarde = Number.parseFloat(waarde.toPrecision(2));
        if ( waarde == .5 ) {
            waarde = '½';
        }
        else if ( waarde == .33 ) {
            waarde = '⅓';
        }
        else if ( waarde == .67 ) {
            waarde = '⅔';
        }
        else if ( waarde == .25 ) {
            waarde = '¼';
        }
        else if ( waarde == .75 ) {
            waarde = '¾';
        }
        else if ( waarde < 2 ) {
            waarde = Math.round(waarde*5) / 5;
        }
        else if ( waarde < 10 ) {
            waarde = Math.round(waarde*2) / 2;
        }
    }
    
    if ( waarde == 0 ) {
        return '0';
    }
    return `${waarde}${eenheid}`;
}

/**
 * 
 * @param {string} string 
 */
function get_precision( string ) {
    string = String(string);
    string.replace('-', '');
    let [integer, fraction] = string.split('.');
    integer ??= '';
    fraction ??= '';
    const m_int = integer.match(/^0*(.*)/);
    let m_fraction;
    if ( integer == '' || integer == 0 ) {
        m_fraction = fraction.match(/^0*(.*?)0*$/);
    } else {
        m_fraction = fraction.match(/(.*?)0*$/);
    }
    m_int[1] ??= '';
    m_fraction[1] ??= '';
    const length = m_int[1].length + m_fraction[1].length;
    if ( length == 0 ) {
        return 1;
    } else {
        return length;
    }
}

document.getElementById('aantal-personen').addEventListener('input', update_aantal);
update_aantal();
