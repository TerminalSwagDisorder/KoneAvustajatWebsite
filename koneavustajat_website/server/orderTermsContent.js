const heading = (section, text) => ({
	type: "heading",
	identifier: `terms.${section}.title`,
	text
});

const paragraph = (identifier, text) => ({
	type: "paragraph",
	identifier: `terms.${identifier}`,
	text
});

const list = (section, items) => ({
	type: "list",
	items: items.map(([name, text]) => ({
		identifier: `terms.${section}.${name}`,
		text
	}))
});

module.exports = [
	{
		type: "title",
		identifier: "terms.header.title",
		text: "Tilaus- ja palveluehdot"
	},
	paragraph(
		"header.description",
		"Nämä ehdot koskevat KoneAvustajien kuluttaja-asiakkaiden tilauksia ja palveluita. Tilausta koskeva ehtoversio toimitetaan asiakkaalle tilausvahvistuksen yhteydessä. Ehdot eivät rajoita kuluttajan pakottavia lakisääteisiä oikeuksia."
	),

	heading("seller", "Myyjä ja yhteydenotot"),
	paragraph("seller.name", "Yrityksen nimi: KoneAvustajat"),
	paragraph("seller.business_id", "Y-tunnus: 3365106-1"),
	paragraph("seller.email", "Sähköposti: benniw139@gmail.com"),
	paragraph(
		"seller.address",
		"Postiosoite ja palautusosoite: [Lisää yrityksen postiosoite ja mahdollinen erillinen palautusosoite]"
	),
	paragraph("seller.phone", "Puhelin: [Lisää asiakaspalvelun puhelinnumero]"),

	heading("ordering", "Tilaaminen, maksaminen ja toimitus"),
	paragraph(
		"ordering.purchase",
		"Verkkokaupan tilaus tehdään yksityisasiakkaana. Tilauksen tuotteet, hinnat, verot sekä työ-, käsittely- ja mahdolliset toimitusmaksut esitetään ennen tilauksen tekemistä. Käytettävissä olevat maksutavat esitetään kassalla."
	),
	paragraph(
		"ordering.delivery",
		"Toimitus- ja noutotavat sekä toimitusaika: [Lisää todelliset toimitusalueet, toimitustavat, toimitusajat ja toimituskulujen määräytyminen]. Mahdollisista viivästyksistä ilmoitetaan asiakkaalle."
	),
	paragraph(
		"ordering.confirmation",
		"Asiakas saa tilausvahvistuksen ja tilausta koskevat ehdot sähköpostitse. Maksamaton tilausvahvistus ei ole todiste suoritetusta maksusta. Tilauksen maksutilanne näkyy tilauksen tiedoissa."
	),

	heading("warranty", "Takuu, korjaus ja tekninen tuki"),
	list("warranty", [
		[
			"one_month",
			"1 kk myyjän myöntämä takuu valmistus- ja materiaalivirheille sekä normaalissa käytössä ilmeneville vioille; tämä vapaaehtoinen takuu ei koske SSD- tai virtalähdekomponentteja."
		],
		[
			"repair",
			"3 kk maksuton korjaus valmistus- ja materiaalivirheille alkuperäisissä tuotteissa ja alkuperäisessä kokoonpanossa."
		],
		[
			"support",
			"6 kk tekninen tuki sähköpostitse tai etätukena. Tuki ei sisällä erikseen laskutettavia huolto- tai muita laajempia palveluita."
		]
	]),
	paragraph(
		"warranty.statutory",
		"Edellä kuvatut ajat tai rajaukset eivät rajoita kuluttajansuojalain mukaista virhevastuuta. Myyjän lakisääteinen vastuu voi jatkua niiden jälkeen ja koskee myös tuotteita tai vikoja, jotka eivät kuulu vapaaehtoiseen takuuseen."
	),
	paragraph(
		"warranty.manufacturer",
		"Tuotteella voi lisäksi olla valmistajan takuu. Asiakas voi ottaa takuu- ja virheasioissa yhteyttä KoneAvustajiin. Autamme tarvittaessa valmistajan tai maahantuojan takuuprosessin käynnistämisessä; valmistajan takuu ei poista myyjän lakisääteistä vastuuta."
	),
	paragraph(
		"warranty.exclusions",
		"Vapaaehtoinen takuu ei kata asiakkaan virheellisestä käytöstä, asennuksesta, tapaturmasta tai muusta asiakkaan puolella olevasta syystä aiheutunutta vikaa. Pelkkä laitteen muuttaminen ei poista vastuuta sellaisesta virheestä, joka ei johdu muutoksesta."
	),
	paragraph(
		"warranty.claims",
		"Ilmoita viasta asiakaspalveluun ja kerro tilausnumero sekä vian kuvaus. Ostoksen voi osoittaa kuitilla, tilauksen tiedoilla tai muulla luotettavalla selvityksellä. Tämän tietyn kuitin esittäminen ei ole lakisääteisen virhevastuun edellytys."
	),

	heading("withdrawal", "Peruuttaminen ja palautukset"),
	paragraph(
		"withdrawal.period",
		"Kuluttajalla on etämyynnissä yleensä 14 päivän peruuttamisoikeus. Tavaran osalta aika alkaa vastaanottamisesta ja palvelun osalta sopimuksen tekemisestä. Peruuttamisesta voi ilmoittaa yksiselitteisesti esimerkiksi sähköpostilla tai tämän asiakirjan lopussa olevalla peruuttamislomakkeella. Pelkkä tavaran noutamatta jättäminen ei ole peruuttamisilmoitus."
	),
	paragraph(
		"withdrawal.return",
		"Tavara palautetaan viimeistään 14 päivän kuluessa peruuttamisilmoituksesta. Asiakas vastaa tavanomaisen peruutuksen suorista palautuskuluista, jos tästä on kerrottu ennen tilausta. Palautuskulut: [Lisää palautuskulut tai niiden arvio erityisesti tuotteille, joita ei voi palauttaa tavallisena postilähetyksenä]. Virheellisen tuotteen palautuksesta ei peritä asiakkaalta myyjän vastuulle kuuluvia kuluja."
	),
	paragraph(
		"withdrawal.refund",
		"Palautamme peruutetusta sopimuksesta saadut maksut, myös edullisimman tarjoamamme tavanomaisen toimitustavan kustannuksen, viimeistään 14 päivän kuluessa peruuttamisilmoituksesta. Tavarakaupassa voimme odottaa tavaran palautumista tai selvitystä sen lähettämisestä. Palautus tehdään lähtökohtaisesti samalla maksutavalla ilman palautuksesta aiheutuvia kuluja."
	),
	paragraph(
		"withdrawal.condition",
		"Tuotteeseen saa tutustua sen ominaisuuksien ja toimivuuden selvittämiseksi tarpeellisella tavalla. Tätä laajemman käsittelyn aiheuttama todellinen arvonalennus voidaan ottaa huomioon lain mukaisesti. Alkuperäispakkauksen puuttuminen ei yksin estä peruuttamista. Pakkaa palautus huolellisesti ja liitä mukaan riittävät tiedot tilauksen tunnistamiseksi."
	),
	paragraph(
		"withdrawal.additional",
		"Emme tarjoa lakisääteistä peruuttamisoikeutta laajempaa yleistä vaihto- tai palautusoikeutta, ellei siitä ole erikseen sovittu. Tämä ei rajoita asiakkaan oikeuksia virhe- tai viivästystilanteessa."
	),

	heading("fees", "Työ- ja käsittelymaksut"),
	paragraph(
		"fees.calculation",
		"Verkkokaupan työ- ja käsittelymaksu on 10 % tuotteiden verottomasta yhteishinnasta, kuitenkin enintään 200 euroa. Maksu näytetään erikseen ennen tilauksen tekemistä. Erillisistä huoltopalveluista, vianmäärityksestä ja kustannusarvion laatimisesta sekä niiden hinnoittelusta sovitaan ennen työn aloittamista."
	),
	paragraph(
		"fees.cancellation",
		"Työ- ja käsittelymaksua ei pidätetä automaattisesti lakisääteisen peruuttamisen yhteydessä. Peruuttamisaikana aloitetusta erillisestä palvelusta voidaan periä lain edellytysten täyttyessä vain suoritettua osuutta vastaava kohtuullinen korvaus."
	),
	paragraph(
		"fees.early_start",
		"Palvelu aloitetaan ennen peruuttamisajan päättymistä vain asiakkaan erillisestä nimenomaisesta pyynnöstä ja lain edellyttämillä ennakkotiedoilla. Ehtojen tavallinen hyväksyminen ei ole tällainen pyyntö. Kokonaan suoritetun palvelun peruuttamisoikeus voi päättyä vain lain edellyttämällä tavalla."
	),

	heading("substitutions", "Osien korvaaminen"),
	paragraph(
		"substitutions.agreement",
		"Jos tilattua osaa ei ole saatavilla tai sen yhteensopivuudessa tai toimituksessa ilmenee ongelma, voimme ehdottaa korvaavaa tuotetta. Olennaisesta tuote- tai hintamuutoksesta sovitaan asiakkaan kanssa ennen toteuttamista. Asiakkaan vastaamatta jättämistä ei tulkita hyväksynnäksi."
	),
	paragraph(
		"substitutions.price",
		"Sovitun korvaavan tuotteen hintaero huomioidaan tilauksen hinnassa. Edullisemman tuotteen hintaero hyvitetään asiakkaalle. Korvaavaan tuotteeseen sovelletaan sovittuja takuuehtoja ja lakisääteistä virhevastuuta."
	),

	heading("maintenance", "Huoltopalvelut ja asiakkaan tiedot"),
	paragraph(
		"maintenance.scope",
		"Tarjoamme erillisiä huolto-, korjaus-, asennus- ja vianmäärityspalveluita. Maksulliset palvelut erotetaan ostokseen sisältyvästä tuesta sekä myyjän vastuulle kuuluvasta virheen korjaamisesta."
	),
	paragraph(
		"maintenance.additional_work",
		"Jos työ edellyttää lisätoimenpiteitä, ilmoitamme kustannusarvion ja pyydämme hyväksynnän ennen lisätyötä. Jo sovitusta ja suoritetusta työstä sekä erikseen sovitusta vianmäärityksestä voidaan veloittaa, vaikka asiakas ei tilaisi lisäkorjausta, kuluttajansuojalain rajoissa."
	),
	paragraph(
		"maintenance.backups",
		"Asiakkaan tulee mahdollisuuksien mukaan varmuuskopioida tärkeät tiedot ennen laitteen luovutusta ja ilmoittaa tiedoista tai ohjelmista, jotka on erityisesti huomioitava. Varmuuskopiointiohje ei poista palveluntarjoajan vastuuta omasta virheellisestä tai huolimattomasta toiminnasta."
	),
	paragraph(
		"maintenance.liability",
		"Suoritamme palvelut ammattitaitoisesti ja huolellisesti. Palvelun virheeseen ja siitä aiheutuviin vahinkoihin sovelletaan lakisääteistä vastuuta. Ehdot eivät vapauta meitä vastuusta pelkästään sillä perusteella, että vaurio ilmeni huollon aikana."
	),

	heading("collection", "Nouto ja säilytys"),
	paragraph(
		"collection.notification",
		"Ilmoitamme laitteen valmistumisesta tai noutovalmiudesta sähköpostilla tai tekstiviestillä. Nouda laite mahdollisimman pian tai sovi pidemmästä säilytysajasta. Tavanomainen säilytysaika on kaksi kuukautta noutoilmoituksesta."
	),
	paragraph(
		"collection.storage",
		"Mahdollisesta pidemmän säilytyksen maksusta sovitaan etukäteen. Noutamaton laite ei automaattisesti siirry omistukseemme. Noutamatta jätetyn esineen mahdollisessa myynnissä, ilmoituksissa ja tilityksessä noudatetaan sovellettavan lain menettelyä."
	),

	heading("used_parts", "Käytetyt, kunnostetut ja luokittain myytävät tuotteet"),
	paragraph(
		"used_parts.condition",
		"Käytetyt ja kunnostetut tuotteet merkitään tuotetietoihin. Niissä voi olla iän ja käytön mukaisia jälkiä. Tiedossa olevat olennaiset kunto- ja ominaisuustiedot ilmoitetaan ennen tilausta; yleinen maininta käytetystä tuotteesta ei poista lakisääteistä virhevastuuta."
	),
	paragraph(
		"used_parts.categories",
		"Osa tuotteista voidaan myydä ilmoitettuna luokkana, esimerkiksi perus Z170 -emolevynä. Tällöin tarkka merkki ja malli voivat vaihdella, mutta tuotteen on täytettävä ennen tilausta ilmoitetut ominaisuudet ja vähimmäisvaatimukset. Jos haluat tietyn mallin, tilaa erikseen nimetty tuote."
	),

	heading("customer_parts", "Asiakkaan omat komponentit"),
	paragraph(
		"customer_parts.condition",
		"Asiakkaan toimittamissa komponenteissa voi olla ennestään piileviä vikoja tai yhteensopivuusongelmia. Emme anna asiakkaan omalle komponentille myymämme tuotteen takuuta. Tämä ei poista vastuutamme komponentin käsittelystä tai omassa työssämme aiheutetusta vahingosta lain mukaisesti."
	),

	heading("business", "Yritysasiakkaat"),
	paragraph(
		"business.contact",
		"Verkkokaupan tilauspolku on tällä hetkellä tarkoitettu yksityisasiakkaille. Yritysten hankinnoista, tarjouksista ja yhteistyöstä pyydämme ottamaan yhteyttä asiakaspalveluun ennen tilaamista. Yrityskaupan ehdot sovitaan erikseen."
	),

	heading("complaints", "Reklamaatiot ja erimielisyydet"),
	paragraph(
		"complaints.contact",
		"Ota ongelmatilanteessa ensin yhteyttä asiakaspalveluumme ja kerro tilausnumero, ongelman kuvaus ja toivomasi ratkaisu. Nämä ehdot eivät rajoita kuluttajan pakottavia oikeuksia."
	),
	paragraph(
		"complaints.resolution",
		"Jos asia ei ratkea, kuluttaja voi pyytää neuvoa KKV:n kuluttajaneuvonnasta (www.kkv.fi/kuluttajaneuvonta) ja saattaa asian Kuluttajariitalautakunnan käsiteltäväksi (www.kuluttajariita.fi). Ota yhteyttä kuluttajaneuvontaan ennen asian viemistä lautakuntaan."
	),

	heading("withdrawal_form", "Peruuttamislomake"),
	paragraph(
		"withdrawal_form.instructions",
		"Täytä ja toimita tämä lomake vain, jos haluat peruuttaa sopimuksen. Voit myös tehdä muun yksiselitteisen peruuttamisilmoituksen. Vastaanottaja: KoneAvustajat, tämän asiakirjan alussa ilmoitettuun sähköposti- tai postiosoitteeseen."
	),
	paragraph(
		"withdrawal_form.notice",
		"Ilmoitan/Ilmoitamme peruuttavani/peruuttavamme sopimuksen seuraavien tavaroiden ostamisesta / seuraavan palvelun suorittamisesta:"
	),
	paragraph(
		"withdrawal_form.goods",
		"Tavara tai palvelu ja tilausnumero: ________________________________________"
	),
	paragraph(
		"withdrawal_form.dates",
		"Tilattu (päivämäärä) / vastaanotettu (päivämäärä): __________________________"
	),
	paragraph(
		"withdrawal_form.name",
		"Kuluttajan/kuluttajien nimi: _____________________________________________"
	),
	paragraph(
		"withdrawal_form.address",
		"Kuluttajan/kuluttajien osoite: ___________________________________________"
	),
	paragraph(
		"withdrawal_form.signature",
		"Päivämäärä ja allekirjoitus (allekirjoitus vain paperilla): ____________________"
	)
];