/* Starting content for the shop. Everything here can be changed from the owner side, and
   what the owner saves there replaces it. Prices are samples until the owner sets real ones. */
const DEFAULTS = (() => {
  const v = (...a) => a.map(x => (Array.isArray(x) ? { n: x[0], p: x[1] } : { n: x, p: 0 }));
  const q = (...a) => a.map(([n, off]) => ({ n, off }));

  /* Option sets. p is added to the price of each piece (or each square foot). */
  const SETS = {
    invite: { options: [{ name: 'Paper', values: v('Matte 300 gsm', ['Textured ivory', 6], ['Shimmer', 10]) }, { name: 'Size', values: v('5 × 7 in', ['6 × 8 in', 6], ['7 × 10 in', 12]) }, { name: 'Finish', values: v('Print only', ['Gold foil', 8], ['Embossed', 9]) }], qtys: q([100, 0], [200, 10], [300, 15], [500, 25], [1000, 35]), asks: ['Names to print', 'Date and time', 'Venue'] },
    small: { options: [{ name: 'Paper', values: v('Matte 300 gsm', ['Textured ivory', 2], ['Kraft', 1]) }, { name: 'Finish', values: v('Print only', ['Gold foil', 4]) }], qtys: q([50, 0], [100, 10], [200, 20], [500, 30]), asks: ['Wording to print'] },
    flex: { unit: 'sqft', options: [{ name: 'Material', values: v('Normal flex 240 gsm', ['Star flex 340 gsm', 8], ['Backlit flex', 16]) }, { name: 'Finish', values: v('Cut to size', ['Eyelets', 1], ['Pipe pockets', 2], ['Iron frame', 30]) }], qtys: q([1, 0], [2, 0], [5, 5], [10, 10]), asks: ['Wording to print'] },
    boardft: { unit: 'sqft', options: [{ name: 'Material', values: v('3 mm board', ['5 mm board', 15]) }, { name: 'Finish', values: v('Matt', 'Gloss', ['With fitting', 40]) }], qtys: q([1, 0], [2, 0], [5, 5], [10, 10]), asks: ['Wording to print'] },
    standee: { options: [{ name: 'Size', values: v('2.5 × 6 ft', ['3 × 6 ft', 250], ['4 × 6 ft', 700]) }, { name: 'Material', values: v('Star flex', ['Non-curl media', 300]) }], qtys: q([1, 0], [2, 5], [5, 10], [10, 15]), asks: ['Wording to print'] },
    vinylft: { unit: 'sqft', options: [{ name: 'Material', values: v('White vinyl', ['Clear vinyl', 10], ['Long-life outdoor vinyl', 25]) }, { name: 'Finish', values: v('Gloss', 'Matt', ['Laminated', 12]) }], qtys: q([1, 0], [2, 0], [5, 5], [10, 10]), asks: [] },
    sticker: { options: [{ name: 'Size', values: v('2 × 2 in', ['3 × 3 in', 1.2], ['4 × 4 in', 2.5]) }, { name: 'Shape', values: v('Round', 'Square', 'Rectangle', ['Cut to your shape', 0.5]) }, { name: 'Finish', values: v('Gloss', 'Matt', ['Spot gloss', 1]) }], qtys: q([100, 0], [250, 15], [500, 25], [1000, 40]), asks: [] },
    vcard: { options: [{ name: 'Paper', values: v('300 gsm', ['350 gsm', 0.4], ['Textured', 1.2]) }, { name: 'Finish', values: v('Matt', 'Gloss', ['Velvet', 1], ['Rounded corners', 0.5]) }, { name: 'Printing', values: v('One side', ['Both sides', 0.5]) }], qtys: q([100, 0], [250, 15], [500, 30], [1000, 45]), asks: ['Name, job title and phone', 'Shop name and address'] },
    leaflet: { options: [{ name: 'Size', values: v('A5', ['A4', 1.5], ['A3', 4]) }, { name: 'Paper', values: v('90 gsm', ['130 gsm', 0.8], ['170 gsm', 1.6]) }, { name: 'Printing', values: v('One side', ['Both sides', 1]) }], qtys: q([500, 0], [1000, 20], [2000, 30], [5000, 45]), asks: [] },
    sheetfed: { options: [{ name: 'Size', values: v('A4', 'A5', ['Legal', 0.5]) }, { name: 'Paper', values: v('90 gsm', ['100 gsm', 0.5], ['Bond 100 gsm', 1.2]) }, { name: 'Printing', values: v('Single colour', ['Full colour', 1.5]) }], qtys: q([100, 0], [250, 10], [500, 20], [1000, 35]), asks: ['Wording to print'] },
    bound: { options: [{ name: 'Size', values: v('A5', ['A4', 35]) }, { name: 'Pages', values: v('96 pages', ['200 pages', 30], ['300 pages', 55]) }, { name: 'Binding', values: v('Centre pin', ['Spiral', 12], ['Hard cover', 45]) }], qtys: q([25, 0], [50, 8], [100, 15], [500, 25]), asks: ['Wording for the cover'] },
    billbook: { options: [{ name: 'Size', values: v('A5', ['A4', 60], ['1/3 A4', -20]) }, { name: 'Copies', values: v('2 copies', ['3 copies', 45], ['4 copies', 85]) }, { name: 'Printing', values: v('Single colour', ['Full colour', 40]) }], qtys: q([5, 0], [10, 8], [25, 15], [50, 22]), asks: ['Shop name, address and GSTIN', 'Starting number'] },
    idcard: { options: [{ name: 'Material', values: v('PVC card', ['Laminated paper', -15], ['Smart chip PVC', 45]) }, { name: 'Printing', values: v('One side', ['Both sides', 8]) }, { name: 'Holder', values: v('No holder', ['Clear holder', 8], ['Holder and printed lanyard', 30]) }], qtys: q([10, 0], [50, 15], [100, 25], [500, 35]), asks: ['School or company name'] },
    lany: { options: [{ name: 'Width', values: v('12 mm', ['16 mm', 3], ['20 mm', 6]) }, { name: 'Hook', values: v('Metal hook', ['Fish hook', 2], ['Safety clip', 4]) }], qtys: q([50, 0], [100, 12], [250, 22], [500, 30]), asks: ['Wording to print'] },
    award: { options: [{ name: 'Size', values: v('A4', ['A3', 25]) }, { name: 'Paper', values: v('300 gsm art card', ['Textured parchment', 8]) }, { name: 'Finish', values: v('Print only', ['Gold foil border', 12], ['With frame', 140]) }], qtys: q([10, 0], [50, 15], [100, 25], [250, 35]), asks: ['Wording to print'] },
    carton: { options: [{ name: 'Size', values: v('Small', ['Medium', 4], ['Large', 9]) }, { name: 'Material', values: v('300 gsm board', ['Kraft board', 1], ['Corrugated 3 ply', 5]) }, { name: 'Finish', values: v('Matt', 'Gloss', ['Gold foil logo', 4]) }], qtys: q([100, 0], [250, 12], [500, 25], [1000, 40]), asks: ['Inside size you need, in inches'] },
    bags: { options: [{ name: 'Size', values: v('Small', ['Medium', 5], ['Large', 11]) }, { name: 'Handle', values: v('Twisted paper', ['Cotton rope', 4], ['Satin ribbon', 7]) }, { name: 'Printing', values: v('Single colour', ['Full colour', 5]) }], qtys: q([100, 0], [250, 12], [500, 22], [1000, 35]), asks: [] },
    count: { options: [{ name: 'Printing', values: v('Single colour', ['Full colour', 2]) }], qtys: q([100, 0], [250, 12], [500, 22], [1000, 35]), asks: [] },
    gift: { options: [{ name: 'Printing', values: v('Logo only', ['Full colour', 20], ['Name on each piece', 15]) }], qtys: q([10, 0], [25, 8], [50, 15], [100, 25]), asks: ['Wording to print'] },
    stamp: { options: [{ name: 'Ink', values: v('Blue', 'Violet', 'Black', 'Red') }, { name: 'Size', values: v('Small', ['Medium', 80], ['Large', 180]) }], qtys: q([1, 0], [2, 5], [5, 10]), asks: ['Exact wording for the stamp'] },
    cal: { options: [{ name: 'Size', values: v('Standard', ['Large', 35]) }, { name: 'Paper', values: v('170 gsm', ['250 gsm', 18]) }], qtys: q([50, 0], [100, 12], [250, 22], [500, 32]), asks: ['Shop name and phone to print'] },
  };

  /* name | picture | sample price (0 = quote only) | tag | words in the picture | description */
  const CATS = [
    { id: 'wedding', name: 'Wedding Invitations', short: 'Wedding', bg: '#fbe3ec', ink: '#5b0f38', serif: true, line: 'Lagna patrika, invitation boxes and every small card the wedding needs.',
      promo: { title: 'See it before you print', text: 'Ask for a sample card in the paper and foil you like.', btn: 'Ask for a sample', link: '#samples', bg: '#fbe3ec' },
      groups: [
        ['designs', 'Card designs', 'invite', 'A ready design. Give us the names, date and venue and we set them for you.', null, 'wedding'],
        ['community', 'By tradition', 'invite', 'Set in the wording, symbols and script your family uses.', `Marathi Lagna Patrika|scroll|28|HOT||Traditional Marathi wording, with Ganpati and kuldevta lines set in Devanagari.
Hindu Wedding Cards|fold|32|||Folded card with Ganesh, kalash or mandap artwork.
Muslim Wedding Cards|fold|32|||Nikah and walima cards in Urdu, Hindi, Marathi or English.
Christian Wedding Cards|letter|30|||Clean church wedding cards with an order of service to match.
Sikh Wedding Cards|fold|34|||Anand Karaj cards with Ik Onkar and Gurmukhi setting.
Jain Wedding Cards|fold|34|||Jain wording and symbols on shimmer or textured board.
Buddhist Wedding Cards|fold|30|||Mangal parinay cards with Buddha vandana wording.`],
        ['style', 'By style', 'invite', 'Pick the build of the card first, then the design.', `Box Invitations|giftbox|140|HOT||A rigid box with the card, inserts and room for sweets or dry fruit.
Scroll Invitations|scroll|85|||Rolled fabric or paper farman with rods and tassels.
Laser Cut Cards|laser|58|NEW||Fine jaali patterns cut through the cover.
Padded Cards|fold|75|||Soft padded cover in velvet or satin finish.
Gold Foil Cards|fold|48|||Real foil on names, borders and symbols.
Single Sheet Cards|flyer|14||Shubh vivah|One strong printed sheet. The simplest way to invite a full village.
Photo Cards|frame|38|||Your photo printed on the cover.
Acrylic Invitations|pvc|180|NEW||Clear acrylic with raised print.`],
        ['functions', 'Functions', 'small', 'Matching cards for the days around the wedding.', `Engagement Cards|fold|22|||Sakharpuda and ring ceremony invitations.
Haldi and Mehndi Cards|flyer|12||Haldi|Bright small cards for the smaller functions.
Sangeet Cards|flyer|12||Sangeet|One card for the night of music.
Reception Cards|letter|18|||A separate card for reception guests.
Save the Date|calendar|10|||Send the date early, the full card later.
WhatsApp E-Invite|poster|0|NEW|You are invited|A picture or video invite made to send on WhatsApp.`],
        ['stationery', 'Wedding stationery', 'small', 'The small pieces, printed to match the card.', `Envelopes and Liners|envelope|6|||Printed envelopes with a patterned lining.
Shagun Envelopes|envelope|8|HOT||Money envelopes with your family name.
Thank You Cards|letter|7|||A short note to go with the return gift.
RSVP and Information Cards|letter|6|||Travel, stay and timing on one insert.
Gift Tags and Stickers|tag|4|||For return gifts and mithai boxes.
Wedding Carry Bags|bag|32|||Paper bags in the card's colours.`],
        ['day', 'On the wedding day', 'small', 'Printed pieces for the hall.', `Welcome Board|standee|900|HOT|Welcome|A tall printed board for the entrance.
Rukhwat Name Boards|board|350||Rukhwat|Name plates and labels for the rukhwat display.
Table Numbers|tent|15|||Folded cards that stand on their own.
Menu Cards|letter|16|||One for every table or buffet counter.
Wedding Books and Itineraries|book|95||Itinerary|A small book of rituals, people and timings.
Selfie Frames|frame|650|||A cut-out photo frame with your names.`],
        ['occasions', 'Other occasions', 'small', 'Invitations for the rest of the family calendar.', `Birthday Invitations|flyer|12||Birthday|
Naming Ceremony Cards|fold|14||| Barse and namkaran cards.
Munj Invitations|scroll|22|||Upanayan and vratabandha cards.
Housewarming Cards|fold|14|||Vastu shanti and gruhapravesh invitations.
Dohale Jevan Cards|flyer|14||Dohale jevan|Baby shower cards in Marathi or English.
Remembrance Cards|letter|10|||Quietly set cards for shraddh and prayer meetings.`, 'occasion']] },

    { id: 'flex', name: 'Flex & Banner Printing', short: 'Flex & Banners', bg: '#ffe6d6', ink: '#5a1f06', line: 'Banners, boards and standees, priced by the square foot.',
      promo: { title: 'Know the size already?', text: 'Type the width and height on any banner and see the price.', btn: 'Price a banner', link: '#p-flex-flex-banner', bg: '#ffe6d6' },
      groups: [
        ['designs', 'Ready banner designs', 'flex', 'Pick a design and give us the wording.', '', 'flex'],
        ['banners', 'Banners', 'flex', 'Printed in full colour to any size.', `Flex Banner|banner|12|HOT|Grand opening|The everyday outdoor banner, for shops, events and announcements.
Star Flex Banner|banner|20||Big sale|Smoother and stronger, for banners people see up close.
Backlit Flex|board|28||Your shop name|Lets light through evenly, for glow boards.
Cloth Banner|banner|35||Welcome|Printed on fabric. It folds away without creasing.
Birthday Banner|banner|15||Happy birthday|Send the photo and name and we design it.
Wedding Banner|banner|18||Shubh vivah|For the gate, the stage and the road.
Political and Rally Banner|banner|12||Jahir sabha|Large runs of the same design.`],
        ['standees', 'Standees', 'standee', 'Stand on their own, indoors or in a doorway.', `Roll-up Standee|standee|1100|HOT|Welcome|Pulls out of its own base and packs into a bag.
X Standee|standee|650||Offers|Light frame for short events.
Cut-out Standee|standee|1500||Hello|Cut around a person or product.
Promo Table|board|3200||Try it free|A folding counter with printed panels.`],
        ['boards', 'Boards and signs', 'boardft', 'Rigid boards for walls, shopfronts and roads.', `Sunboard Printing|poster|55|HOT|Today's menu|Light foam board for shops, menus and displays.
Shop Name Board|board|110|||Printed or cut-letter boards for the shopfront.
Glow Sign Board|board|190||Open late|Lit from inside so it reads at night.
LED Letter Board|board|700|NEW|Your brand|Raised letters with LED light.
ACP Board|board|240|||Aluminium panel that stays flat outdoors.
Flute Board|poster|18||To let|Low-cost corrugated board for poles and gates.
No Parking Board|poster|35||No parking|`],
        ['window', 'Window and wall', 'vinylft', 'Printed film for glass and walls.', `One Way Vision|glass|45|HOT|Open|See out, not in. For shop and office glass.
Frosted Glass Film|glass|60||Office|Privacy film with your logo cut into it.
Wall Branding|board|65||Our story|Printed film for a full wall.
Floor Graphics|round|80||This way|Non-slip film with arrows, logos or offers.`],
        ['events', 'Events and festivals', 'flex', 'For mandaps, stages and processions.', `Ganpati Mandal Banner|banner|15|HOT|Ganpati bappa|For the mandap, the gate and sponsors.
Stage Backdrop|poster|22||Annual day|One seamless print for the full stage.
Welcome Arch|board|26||Swagat|Printed panels for an entrance gate.
Flags and Bunting|flags|40|||Strings of printed flags.
Photo Booth Backdrop|frame|24|||`]] },

    { id: 'school', name: 'School & Corporate Printing', short: 'School & Corporate', bg: '#e1edfb', ink: '#0d2c55', line: 'From admission forms to annual reports, printed in one place.',
      promo: { title: 'Printing for a whole school?', text: 'Send one list. Get one price for ID cards, diaries and report cards.', btn: 'Get a quote', link: '#quote', bg: '#e1edfb' },
      groups: [
        ['id', 'ID cards', 'idcard', 'Send a list and photos. We print one for each person.', `School ID Cards|id|35|HOT|School|
Company ID Cards|id|45||Staff|
Visitor Passes|id|18||Visitor|Numbered passes for the gate.
Printed Lanyards|lanyard|18|||Your name woven or printed along the strap.
Name Badges|round|40||Your name|Pin or magnet badges.`],
        ['school', 'School printing', 'bound', 'Set up once, printed again every year.', `School Diaries|book|70|HOT|Diary|With calendar, rules, timetable and remarks pages.
School Notebooks|book|32||Notebook|Your school's cover on ruled, square or plain pages.
Report Cards|table|14|||Progress cards in Marathi, Hindi or English.
Answer Sheets|table|3||Answer sheet|With your school name, seat number and marks box.
Question Papers|table|2||Exam|Printed privately and packed by class.
Admission Forms|table|3||Admission|
Fee Receipt Books|bill|90||Fee receipt|Numbered, with carbonless copies.
Attendance Registers|file|110|||`],
        ['awards', 'Certificates and awards', 'award', 'For annual day, sports day and long service.', `Certificates|certificate|15|HOT||Printed with each winner's name if you send a list.
Foil Certificates|certificate|32||Award|Gold foil border and seal.
Leaving Certificates|table|8||Leaving certificate|Numbered and ready to fill in.
Trophies and Name Plates|stamp|220||Winner|
Sashes and Badges|lanyard|45|||`],
        ['office', 'Office printing', 'sheetfed', 'Everyday papers with your name on them.', `Company Profiles|brochure|85|||A bound book that introduces the company.
Presentation Folders|folder|28|HOT||With pockets and a slot for a visiting card.
Annual Reports|book|120||Annual report|
Corporate Diaries|book|180||2027|With your logo on the cover and printed pages in front.
Employee Forms|table|2||Leave form|
Files and Record Folders|file|22|||`],
        ['gifts', 'Corporate gifts', 'gift', 'Printed with a logo, a name or both.', `Printed Mugs|mug|140|HOT||
Printed Pens|pen|18|||
Printed T-Shirts|shirt|220|||For teams, events and sports days.
Tote Bags|bag|95|NEW||
Photo Frames|frame|180|||
Fridge Magnets|die|35|NEW|Hello!|`]] },

    { id: 'offset', name: 'Offset & Digital Printing', short: 'Offset & Digital', bg: '#fff0c9', ink: '#573c00', line: 'Offset for thousands, digital for a few. We tell you which costs less.',
      promo: { title: 'Need only a few copies?', text: 'Digital printing has no plate cost, so small runs stay cheap.', btn: 'Ask for a price', link: '#quote', bg: '#fff0c9' },
      groups: [
        ['designs', 'Ready card designs', 'vcard', 'Pick a design and send your name, work and number.', '', 'card'],
        ['cards', 'Visiting cards', 'vcard', 'Printed on both sides if you like, trimmed and boxed.', `Standard Visiting Cards|card|2|HOT||
Matt and Velvet Cards|card|3|||A soft finish that does not show fingerprints.
Foil Visiting Cards|card|6|NEW||Gold, silver or copper foil on the name or logo.
Spot UV Cards|card|5|||Gloss only where you want it.
Textured Cards|card|4|||
Transparent PVC Cards|pvc|12|||
Kraft Cards|card|3.5|||Brown recycled board for a natural look.`],
        ['promo', 'Leaflets and brochures', 'leaflet', 'For counters, letterboxes and newspaper inserts.', `Pamphlets and Handbills|flyer|1.2|HOT|Big sale|
Flyers|flyer|2.5||New shop|Heavier paper for handing out in person.
Brochures|brochure|9|||Folded in two, three or four.
Booklets and Catalogues|book|45||Catalogue|Stapled or bound, from 8 pages up.
Posters|poster|12|||
Dodgers in Marathi|flyer|1.2||Mahasale|Written and set in Marathi for local reach.`],
        ['books', 'Books and magazines', 'bound', 'For authors, trusts, schools and mandals.', `Book Printing|book|90||Your title|
Magazines and Souvenirs|book|60||Smaranika|Smaranika and annual issues with advertisement pages.
Ahwal and Reports|book|40||Ahwal|Yearly reports for societies and trusts.
Spiral Bound Books|pad|55||Notes|
Religious Books and Aarti Sangrah|book|15||Aarti sangrah|`],
        ['calendars', 'Calendars', 'cal', 'Your shop on the customer’s wall all year.', `Wall Calendars|calendar|28|HOT||
Table Calendars|calendar|45|||
Tear-off Date Calendars|pad|60||2027|
Pocket Calendars|card|2|||
Panchang Calendars|calendar|32|||With tithi, festivals and muhurat.`],
        ['digital', 'Quick digital prints', 'leaflet', 'Short runs, printed from your file.', `Colour Printouts|letter|8|||
Black and White Printouts|table|1||Pages|
Lamination|pvc|15|||
Photo Prints|frame|12|||
Project and Thesis Binding|book|180||Thesis|Hard cover with foil lettering.`]] },

    { id: 'packaging', name: 'Packaging & Box Printing', short: 'Packaging', bg: '#e9e3f7', ink: '#2c1d57', line: 'Boxes, bags and pouches made to the size of what you sell.',
      promo: { title: 'Diwali boxes take time', text: 'Send your sizes early and approve the box before the rush.', btn: 'Plan my boxes', link: '#quote', bg: '#e9e3f7' },
      groups: [
        ['food', 'Food boxes', 'carton', 'Printed board boxes for sweets, bakes and meals.', `Sweet Boxes|sweet|9|HOT|Mithai|250 g, 500 g and 1 kg mithai boxes.
Cake Boxes|kraft|12|||
Pizza Boxes|pizza|14|||
Biryani and Meal Boxes|kraft|12|||
Dry Fruit Boxes|giftbox|65|||
Farsan and Namkeen Boxes|sweet|10||Farsan|`],
        ['product', 'Product boxes', 'carton', 'Folded cartons that fit your product.', `Mono Cartons|box|5|HOT||Folding boxes for medicine, cosmetics and small goods.
Corrugated Boxes|kraft|18|||Strong boxes for transport and couriers.
Mailer Boxes|kraft|35|NEW||For parcels that open like a gift.
Rigid Gift Boxes|box|90|||
Jewellery Boxes|giftbox|70|||
Garment and Saree Boxes|sweet|28||Sarees|
Agarbatti and Dhoop Boxes|box|4|||
Shoe Boxes|kraft|40|||`],
        ['carry', 'Bags', 'bags', 'With your name on both sides.', `Paper Carry Bags|bag|14|HOT||
Kraft Paper Bags|bag|11|||
Luxury Rope Handle Bags|bag|45|||
Non-woven Bags|bag|9|||
Medicine and Grocery Covers|envelope|1.5|||`],
        ['wrap', 'Pouches and wraps', 'count', 'For everything that is not a box.', `Stand-up Pouches|pouch|9|NEW||With zip lock, for masala, tea and dry goods.
Sleeves and Belly Bands|box|4|||
Butter Paper and Food Wrap|letter|2|||
Printed Paper Cups|cup|2|||
Printed Packing Tape|tape|85|||
Tissue and Wrapping Paper|flags|6|||`],
        ['tags', 'Tags and inserts', 'count', 'The small print that finishes the pack.', `Hang Tags|tag|3|HOT||
Jewellery Tags|tag|2|||
Header Cards|flyer|3||Rs 50|
Thank You Inserts|letter|2|||
Warranty Cards|card|2|||`]] },

    { id: 'stickers', name: 'Vinyl & Sticker Printing', short: 'Stickers', bg: '#ffe2e0', ink: '#5c1512', line: 'Any shape, any size, on paper, vinyl or foil.',
      promo: { title: 'Not sure which sticker sticks?', text: 'Tell us the surface and we suggest the right material.', btn: 'Ask us', link: '#contact', bg: '#ffe2e0' },
      groups: [
        ['designs', 'Ready label designs', 'sticker', 'Pick a design and we set your own name on it.', '', 'label'],
        ['paper', 'Paper stickers', 'sticker', 'For boxes, jars and envelopes kept indoors.', `Gloss and Matt Paper Stickers|round|1.5|HOT||
Kraft Paper Stickers|round|1.8||Natural|
Fluorescent Stickers|die|1.8||Offer|
Metallic Gold and Silver Stickers|round|3||Premium|
Removable Stickers|sheet|2|||Peels off without leaving glue.`],
        ['vinyl', 'Vinyl stickers', 'sticker', 'Waterproof, and made to stay outside.', `White Vinyl Stickers|die|3|HOT||
Clear Vinyl Stickers|round|3.5||Clear|
Vehicle and Bumper Stickers|vehicle|25|||
Helmet and Laptop Stickers|die|8||Hello!|
Hologram Stickers|round|4||Genuine|
UV DTF Transfer Stickers|die|10|NEW||Rubs on to glass, metal and plastic with no background.`],
        ['labels', 'Product labels', 'sticker', 'On sheets or rolls, ready for your counter.', `Bottle and Jar Labels|roll|2|HOT||
Food Labels|roll|1.8|||With space for FSSAI number, date and weight.
Cosmetic and Pharma Labels|roll|2.2|||
Barcode and Price Labels|roll|0.6|||
Sticker Sheets|sheet|12|||
Address and Courier Labels|sheet|1.2|||`],
        ['finish', 'By finish', 'sticker', 'One detail that makes a small sticker look costly.', `Foil Stickers|round|4|NEW|Gold|
Embossed Stickers|round|5|||
Dome 3D Stickers|die|9||Hello!|Clear raised resin over the print.
Warranty Void Stickers|sheet|1.5|||
Wax Seal Stickers|round|6||Shubh|`],
        ['large', 'Vinyl by the foot', 'vinylft', 'Cut or printed to the size you give.', `Vinyl Printing|glass|28|HOT|Offers|
Cut Vinyl Lettering|glass|45||Open|Letters and logos with no background.
Vehicle Branding|vehicle|60|||
Radium Reflective Stickers|vehicle|70||Caution|
Wall Decals|board|50||Dream big|
Glass Door Stickers|glass|40||Pull|`]] },

    { id: 'stationery', name: 'Stationeries', short: 'Stationery', bg: '#f3ebe6', ink: '#43291f', line: 'Bill books, letterheads and supplies for shops, offices and schools.',
      promo: { title: 'New GST bill book?', text: 'Send your old one on WhatsApp. We set the new one to match.', btn: 'Start a bill book', link: '#p-stationery-gst-bill-books', bg: '#f3ebe6' },
      groups: [
        ['bills', 'Bill and account books', 'billbook', 'Numbered and perforated, with carbonless copies.', `GST Bill Books|bill|120|HOT||
Receipt Books|bill|80||Receipt|
Challan Books|bill|90||Delivery challan|
Quotation Pads|pad|85||Quotation|
Voucher Pads|pad|60||Voucher|
Donation Receipt Books|bill|85||Pavti|For temples, mandals and trusts.
Order Books|bill|85||Order|`],
        ['papers', 'Letterheads and envelopes', 'sheetfed', 'Your name at the top of every page.', `Letterheads|letter|3|HOT||
Printed Envelopes|envelope|4|||
Compliment Slips|letter|2|||
Doctor Prescription Pads|pad|1.5||Dr.|
Continuous Computer Paper|table|1.5||Statement|`],
        ['pads', 'Pads and notebooks', 'bound', 'To write on, with your name on the cover.', `Notepads|pad|35|HOT|Notes|
Registers and Ledgers|file|120|||
Notebooks|book|40||Notebook|
Sticky Notes|pad|45||To do|
Diaries|book|160||2027|
Khata and Rojmel Books|book|150||Shubh labh|Red cloth account books for the new year.`],
        ['stamps', 'Stamps and seals', 'stamp', 'Made from your exact wording.', `Self-ink Stamps|stamp|350|HOT|Paid|
Pre-ink Stamps|stamp|450||Received|
Rubber Stamps|stamp|150||Sign here|
Company Round Seals|stamp|400||Seal|
Date Stamps|stamp|380||12 Dec|`],
        ['supplies', 'Office and school supplies', 'gift', 'Ready stock from the shop shelf.', `Pens and Pencils|pen|10|||
Files and Box Files|file|60|||
Copier Paper|letter|0|||Ask for today's ream price.
Drawing and Craft Supplies|pen|0|NEW||Ask us what is in stock.
Desk Calendars|calendar|60|||`]] },
  ];

  const WORDS = { invite: 'Names, date and venue printed as you give them.', flex: 'Give the width and height in feet to see the price.', boardft: 'Give the width and height in feet to see the price.', vinylft: 'Give the width and height in feet to see the price.' };
  const categories = [], products = [];
  CATS.forEach((c, ci) => {
    categories.push({ id: c.id, name: c.name, short: c.short, line: c.line, bg: c.bg, ink: c.ink, serif: !!c.serif, on: true, photo: [], promo: { on: true, ...c.promo }, groups: c.groups.map(([id, name, , blurb]) => ({ id, name, blurb })) });
    c.groups.forEach(([gid, , set, blurb, rows, ready], gi) => {
      const s = SETS[set];
      const add = (name, art, price, tag, label, desc, extra) => products.push({
        id: c.id + '-' + slug(name), cat: c.id, group: gid, name, desc: (desc || '').trim() || blurb + (WORDS[set] ? ' ' + WORDS[set] : ''), art, pal: (ci + gi + products.length) % 6, label: label || '',
        design: '', photos: [], unit: s.unit || 'piece', price, options: copyOf(s.options), qtys: copyOf(s.qtys), asks: [...s.asks], tag: tag || '', featured: tag === 'HOT', on: true, ...extra });
      Art.designs.filter(a => (a.set || 'wedding') === ready).forEach((a, i) => add(a.name, 'fold', a.price, { genda: 'HOT', paithani: 'NEW', raat: 'NEW', haathi: 'NEW', bappa: 'HOT', phool: 'HOT', masala: 'HOT' }[a.id], '', a.desc, { design: a.id, pal: i % 6 }));
      if (rows) rows.split('\n').forEach(r => { const [n, a, p, t, l, d] = r.split('|'); add(n.trim(), a, +p, t, l, d); });
    });
  });

  const settings = {
    shop: { name: 'Manisha Printers', tagline: 'For every occasion, in print', since: 'Since 1985', logo: [], address: 'R.F. Market, Station Rd, near Annapurna Hotel, Datta Wadi, Chalisgaon, Maharashtra 424101', hours: '' },
    contact: { whatsapp: '919527581111', phone: '', email: '', instagram: 'https://www.instagram.com/manisha_printers_1960/', facebook: 'https://www.facebook.com/p/Manisha-Printers-stationers-100063840878685/', justdial: 'https://www.justdial.com/Chalisgaon/Manisha-Printers-Stationers-Near-Annpurnna-Hotel-Hanuman-Wadi/9999PX257-X257-140304231019-X2C7_BZDET', maps: 'https://maps.app.goo.gl/f4672v8gYNjt7sCE6' },
    payment: { upi: '', payee: 'Manisha Printers', qr: [], mobile: '', note: 'Pay the exact amount, then type the UPI transaction ID below so we can match it.' },
    delivery: { pickup: true, deliver: true, fee: 0, freeAbove: 0, note: 'We confirm the delivery charge on WhatsApp before sending.' },
    owner: { notify: '' },
  };

  const home = {
    strip: ['Since 1985, Station Road, Chalisgaon', 'Pay by UPI with no extra charge', 'Send your design on WhatsApp'],
    hero: { title: 'Good news travels on good paper', text: 'Wedding cards, banners, boxes and bill books from Manisha Printers in Chalisgaon. Pick a card off the line to begin.', btn: 'See wedding cards', link: '#c-wedding', btn2: 'Get a quote', link2: '#quote', bg: '#fde8f2' },
    gallery: { cat: 'wedding' },
    trust: [{ icon: 'press', title: 'Printing since 1985', text: 'Our shop is on Station Road, Chalisgaon' }, { icon: 'proof', title: 'You approve it first', text: 'We send the design before we print' }, { icon: 'rupee', title: 'Pay straight by UPI', text: 'No gateway, no extra charge' }],
    slides: [
      { on: true, title: 'Banners by the square foot', text: 'Type the size, pick the material, see the price.', btn: 'Price a banner', link: '#p-flex-flex-banner', bg: '#ff4e00', ink: '#2b0d00', product: 'flex-flex-banner', photo: [] },
      { on: true, title: 'Boxes with your name on them', text: 'Sweet boxes, cartons and carry bags made to your size.', btn: 'See packaging', link: '#c-packaging', bg: '#ffb100', ink: '#3d2a00', product: 'packaging-sweet-boxes', photo: [] },
      { on: true, title: 'Stickers in any shape', text: 'Paper, vinyl, foil and clear, cut the way you want.', btn: 'See stickers', link: '#c-stickers', bg: '#e5097f', ink: '#ffffff', product: 'stickers-white-vinyl-stickers', photo: [] }],
    band: { on: true, title: 'Can’t find what you’re looking for?', text: 'If it can be printed, ask us.', btn: 'Contact us', link: '#contact' },
    signup: { on: true, title: 'Hear about new designs and offers first' },
    popup: { on: true, title: 'Wedding season', sub: 'Book your cards early', text: 'Season months fill up fast. Send your date now and we keep a place for your order.', btn: 'Get a quote', link: '#quote', bg: '#fbe3ec', from: '', to: '', photo: [] },
  };

  const offers = [{ id: 'sample', on: true, code: 'WELCOME10', title: '10% off your order', type: 'percent', value: 10, min: 500, cat: '', from: '', to: '' }];

  const P = (id, title, col, body) => ({ id, title, col, body: body.trim(), photo: [], on: true });
  const pages = [
    P('about', 'About us', 'info', `Manisha Printers has been printing for Chalisgaon since 1985.
We print wedding cards, banners, school and office stationery, boxes and stickers from our shop at R.F. Market on Station Road.
## How we work
Tell us what you need or pick a product here. We set the design, send it to you to check, and print only after you say yes.
## Visit the shop
Come and feel the papers before you choose. The address and map are on the Contact page.`),
    P('how-to-order', 'How to order', 'info', `## Pick a product
Choose the paper, size, finish and quantity. The price changes as you choose.
## Send your wording or design
Type it in the boxes, attach a file, or send it on WhatsApp.
## Pay by UPI
Scan the QR code or open your UPI app. The amount and order number are already filled in.
## Check the design
We send you the design to approve. Printing starts after that.
## Collect it or have it sent
Pick it up from the shop or ask for delivery.`),
    P('faq', 'Questions people ask', 'info', `## Do you design it for me?
Yes. Send the wording and any photo or logo you have.
## Can I see a sample first?
Yes. Use the Samples page to ask for papers and finished pieces.
## What if I need a different size or quantity?
Use the Quote page and we reply with a price.
## Can I print in Marathi, Hindi or Urdu?
Yes. Send the wording typed or handwritten and check the proof carefully.
## How do I know you received my payment?
We check each UPI payment by hand and mark your order as paid. Keep your transaction ID until then.`),
    P('artwork-guide', 'Artwork guide', 'help', `## Files that print well
PDF, CDR, AI and PSD files are best. For photos, send the original file and not a screenshot.
## Size
Set the page to the finished size and add 3 mm on every side for trimming.
## Colour
Use CMYK. Bright screen colours look a little calmer on paper.
## Fonts
Convert text to curves, or send the font with the file.
## No design?
Send a photo of an old card or a sketch. We can work from that.`),
    P('paper-guide', 'Paper guide', 'help', `## 90 to 100 gsm
Letterheads, pamphlets and forms.
## 130 to 170 gsm
Brochures, flyers and posters.
## 250 to 350 gsm
Visiting cards, wedding cards and certificates.
## Textured and shimmer
For invitations. They take foil and embossing well.
## Kraft
Brown and natural, good for tags, bags and boxes.
## Star flex and vinyl
For outdoor banners, boards and stickers.`),
    P('finish-guide', 'Finish guide', 'help', `## Matt and gloss
Matt is calm and easy to read. Gloss makes photos brighter.
## Velvet
A soft matt film that feels like cloth.
## Foil
Metal colour pressed on to the paper. Best for names and borders.
## Embossing
Raised letters or artwork you can feel.
## Spot UV
Shine on one part of the design only.
## Laser cutting
Fine patterns cut through the paper.`),
    P('delivery', 'Delivery and pickup', 'info', `Collect your order from the shop at R.F. Market, Station Road, or ask us to send it.
The delivery charge depends on weight and distance. We confirm it on WhatsApp before sending.`),
    P('refunds', 'Refunds and reprints', 'info', `Printed work is made for you, so it cannot be returned for a change of mind.
If we made a mistake that was not in the design you approved, tell us and send a photo. We will put it right.
If you cancel before printing starts, we refund what you paid by UPI.`),
    P('privacy', 'Privacy', 'info', `We use your name, number and artwork only to prepare your order and reply to you.
We message you on WhatsApp when you ask us to. Tell us at any time and we stop.
We do not sell your details.`),
    P('terms', 'Terms', 'info', `Please check spelling, dates and phone numbers in the design before you approve it. Printing starts after your approval.
Printed colours can differ slightly from a phone or computer screen.
You confirm that you have the right to print the text, logos and photos you send.`),
  ];
  return { settings, home, categories, products, offers, pages };
})();
