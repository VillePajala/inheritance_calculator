import React from 'react';
import Link from 'next/link';

export default function InfoPage() {
  return (
    <div>
      <h1 className="page-title">Suomen perintölaki (Perintökaari)</h1>

      <div className="alert alert-info" style={{ marginBottom: '1.5rem' }}>
        <strong>Huomio:</strong> Tämä on yleiskatsaus Suomen perintölakiin. Monimutkaisissa tapauksissa
        suosittelemme konsultoimaan lakimiestä.
      </div>

      {/* Parentela System */}
      <div className="card">
        <h2 className="section-title">Parenteelijärjestelmä</h2>
        <p style={{ marginBottom: '1rem', color: 'var(--secondary)' }}>
          Suomen perintölaki perustuu parenteelijärjestelmään, jossa perilliset on jaettu kolmeen ryhmään
          perimysjärjestyksen mukaan. Lähempi parenteeli syrjäyttää aina kauemman.
        </p>

        <div style={{ marginBottom: '1.5rem' }}>
          <h3 style={{ fontSize: '1.125rem', marginBottom: '0.5rem', color: 'var(--primary)' }}>
            1. Parenteeli - Rintaperilliset (ensisijaiset perilliset)
          </h3>
          <ul style={{ marginLeft: '1.5rem', color: 'var(--secondary)' }}>
            <li><strong>Lapset</strong> (mukaan lukien adoptiolapset) perivät ensisijaisesti</li>
            <li>Jokainen lapsi saa yhtä suuren osuuden</li>
            <li><strong>Sijaantulo-oikeus:</strong> Jos lapsi on kuollut ennen vainajaa, hänen osuutensa
                siirtyy hänen lapsilleen (lapsenlapset)</li>
            <li>Sijaantulo ulottuu rajattomasti alaspäin sukupolvien läpi</li>
          </ul>
        </div>

        <div style={{ marginBottom: '1.5rem' }}>
          <h3 style={{ fontSize: '1.125rem', marginBottom: '0.5rem', color: 'var(--primary)' }}>
            2. Parenteeli - Vanhemmat ja sisarukset
          </h3>
          <ul style={{ marginLeft: '1.5rem', color: 'var(--secondary)' }}>
            <li><strong>Vanhemmat</strong> perivät yhtä suurin osuuksin, jos rintaperillisiä ei ole</li>
            <li>Jos vanhempi on kuollut, hänen osuutensa menee <strong>sisaruksille</strong></li>
            <li>Kuolleen sisaruksen osuus menee hänen lapsilleen (veljenpojat/sisarentyttäret)</li>
          </ul>
        </div>

        <div style={{ marginBottom: '1.5rem' }}>
          <h3 style={{ fontSize: '1.125rem', marginBottom: '0.5rem', color: 'var(--primary)' }}>
            3. Parenteeli - Isovanhemmat ja heidän lapsensa
          </h3>
          <ul style={{ marginLeft: '1.5rem', color: 'var(--secondary)' }}>
            <li><strong>Isovanhemmat</strong> perivät, jos 1. ja 2. parenteelissa ei ole perillisiä</li>
            <li>Kuolleen isovanhemman osuus menee hänen lapsilleen (<strong>tädit, sedät, enot</strong>)</li>
            <li className="alert alert-warning" style={{ marginTop: '0.5rem', marginBottom: 0 }}>
              <strong>TÄRKEÄÄ:</strong> Serkut eivät peri Suomen lain mukaan!
            </li>
          </ul>
        </div>
      </div>

      {/* Spouse's Rights */}
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <h2 className="section-title">Lesken asema</h2>

        <div style={{ marginBottom: '1rem' }}>
          <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>
            Jos vainajalla on rintaperillisiä (lapsia):
          </h3>
          <ul style={{ marginLeft: '1.5rem', color: 'var(--secondary)' }}>
            <li>Leski <strong>ei peri</strong></li>
            <li>Leskellä on kuitenkin <strong>lesken suoja</strong>: oikeus hallita jäämistöä jakamattomana</li>
            <li>Leski saa pitää hallinnassaan puolisoiden yhteisenä kotina käytetyn asunnon</li>
            <li>Rintaperilliset voivat vaatia jakoa, mutta lesken hallintaoikeus säilyy</li>
          </ul>
        </div>

        <div style={{ marginBottom: '1rem' }}>
          <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>
            Jos vainajalla ei ole rintaperillisiä:
          </h3>
          <ul style={{ marginLeft: '1.5rem', color: 'var(--secondary)' }}>
            <li>Leski <strong>perii kaiken</strong></li>
            <li>Vainajan vanhemmilla on <strong>toissijainen perimysoikeus</strong>: he voivat periä lesken kuoltua</li>
            <li>Rekisteröity parisuhde rinnastetaan avioliittoon</li>
          </ul>
        </div>

        <div className="alert alert-info">
          <strong>Avio-oikeus:</strong> Ennen perinnönjakoa on tehtävä ositus, jossa määritellään
          avio-oikeuden alainen omaisuus. Tämä laskelma ei ota huomioon ositusta.
        </div>
      </div>

      {/* Forced Share */}
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <h2 className="section-title">Lakiosa (Pakollinen perintöosuus)</h2>

        <p style={{ marginBottom: '1rem', color: 'var(--secondary)' }}>
          Lakiosa on rintaperillisen oikeus saada vähintään tietty osuus perinnöstä,
          vaikka vainaja olisi testamentissaan määrännyt toisin.
        </p>

        <ul style={{ marginLeft: '1.5rem', color: 'var(--secondary)', marginBottom: '1rem' }}>
          <li>Lakiosa on <strong>puolet lakimääräisestä perintöosasta</strong></li>
          <li>Vain <strong>rintaperilliset</strong> (lapset ja heidän jälkeläisensä) ovat oikeutettuja lakiosaan</li>
          <li>Leskellä ei ole lakiosaoikeutta</li>
          <li>Lakiosaa täytyy <strong>vaatia 6 kuukauden kuluessa</strong> testamentin tiedoksisaannista</li>
        </ul>

        <div className="alert alert-warning">
          <strong>Esimerkki:</strong> Jos vainajalla on kaksi lasta ja 100 000 € jäämistö,
          kumpikin lapsi saisi normaalisti 50 000 €. Lakiosa on puolet tästä, eli 25 000 € per lapsi.
          Testamentilla vainaja voi määrätä 50 000 € muualle, mutta lasten tulee saada vähintään 25 000 € kukin.
        </div>
      </div>

      {/* No Heirs */}
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <h2 className="section-title">Jos perillisiä ei ole</h2>

        <p style={{ color: 'var(--secondary)' }}>
          Jos vainajalla ei ole perillisiä eikä testamenttia, perintö menee <strong>Suomen valtiolle</strong>.
          Valtio voi myöntää avustuksia vainajan läheisille, jotka eivät peri lain mukaan
          (esim. avopuoliso tai serkut).
        </p>
      </div>

      {/* Legal Sources */}
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <h2 className="section-title">Lainsäädäntö</h2>

        <ul style={{ marginLeft: '1.5rem', color: 'var(--secondary)' }}>
          <li><strong>Perintökaari (40/1965)</strong> - Suomen perintölain perusta</li>
          <li><strong>Avioliittolaki (234/1929)</strong> - Puolisoiden varallisuusoikeudet</li>
          <li><strong>Perintö- ja lahjaverolaki (378/1940)</strong> - Perintövero</li>
        </ul>
      </div>

      {/* CTA */}
      <div style={{ textAlign: 'center', marginTop: '2rem', marginBottom: '2rem' }}>
        <Link href="/cases/new" className="btn btn-primary">
          Aloita perinnönjaon laskenta →
        </Link>
      </div>
    </div>
  );
}
