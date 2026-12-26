export const runtime = 'edge';
import type { Metadata } from 'next';
import { LegalPage } from '@/components/layout/legal-page';

export const metadata: Metadata = {
  title: 'Data sources and licences | Homeverb',
  description: 'Where Homeverb gets its sold prices, house price index, maps, crime, flood, schools, transport, health and jobs data, and the licences that apply.',
  alternates: { canonical: '/data-sources' },
};

const OGL = <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/" rel="noopener noreferrer">Open Government Licence v3.0</a>;

export default function DataSources() {
  return (
    <LegalPage
      title="Data sources and licences"
      intro="Much of the information on Homeverb comes from public bodies and open projects. We are grateful to them. This page credits each source and the licence it is used under. Data can be out of date or contain errors, and we show it for information only."
    >
      <h2>Property prices</h2>
      <h3>Sold prices (England and Wales)</h3>
      <p>Contains HM Land Registry data © Crown copyright and database right 2026. This data is licensed under the {OGL}. Price Paid Data contains address data processed against Ordnance Survey&apos;s AddressBase Premium product, which incorporates Royal Mail&apos;s PAF® database (Address Data). Price Paid Data does not include every sale: for example leases of 7 years or less, and sales not lodged with HM Land Registry, are not recorded, and recent months are added to as more transactions are registered.</p>
      <h3>UK House Price Index</h3>
      <p>House price index figures are published by HM Land Registry with the Office for National Statistics, Registers of Scotland and Land and Property Services Northern Ireland, under the {OGL}.</p>

      <h2>Maps</h2>
      <ul>
        <li><b>Base maps and cycling map:</b> © <a href="https://www.openstreetmap.org/copyright" rel="noopener noreferrer">OpenStreetMap</a> contributors, available under the Open Database Licence. Cycle routes are drawn with CyclOSM.</li>
        <li><b>Satellite view:</b> imagery © Esri and its data providers.</li>
        <li><b>Supermarkets:</b> shop locations come from OpenStreetMap contributors and can be incomplete or out of date.</li>
        <li><b>Postcodes and places:</b> postcode positions and council areas come from the ONS Postcode Directory (February 2025), held by Homeverb. Place names, and postcodes created since that file, are looked up on <a href="https://postcodes.io" rel="noopener noreferrer">postcodes.io</a>. Contains OS data © Crown copyright and database right; contains Royal Mail data © Royal Mail copyright and database right; contains National Statistics data © Crown copyright and database right.</li>
      </ul>

      <h2>Area information</h2>
      <ul>
        <li><b>Crime:</b> street-level crime from <a href="https://data.police.uk" rel="noopener noreferrer">data.police.uk</a>, under the {OGL}. Locations are approximate and anonymised by the police, and crimes are shown on the nearest street point, so a count does not show a crime at a particular address.</li>
        <li><b>Flood warnings and flood zones:</b> contains Environment Agency information © Environment Agency copyright and/or database right 2026, under the {OGL}. The map shows rivers and sea flood zones 2 and 3 only. It does not cover surface water or groundwater flooding. Check <a href="https://check-long-term-flood-risk.service.gov.uk" rel="noopener noreferrer">gov.uk long-term flood risk</a> for an address.</li>
        <li><b>Road noise:</b> modelled road noise for England from Defra and the Environment Agency, under the {OGL}. It is a model, not a measurement at a property.</li>
        <li><b>Air quality:</b> modelled nitrogen dioxide from UK-AIR, Defra, under the {OGL}. It is a yearly average model, not a reading at a property.</li>
        <li><b>Listed buildings:</b> © Historic England 2026. Contains Ordnance Survey data © Crown copyright and database right 2026. Under the {OGL}, supplied through the planning data service. Spatial data shows the location, not the extent, of a listed building, and is current only to the date of the dataset. The official source is the National Heritage List for England.</li>
        <li><b>Conservation areas:</b> boundaries published by local planning authorities through the planning data service (Ministry of Housing, Communities and Local Government), under the {OGL}. Not every council has published theirs, so the absence of a boundary on our map does not mean a home is outside a conservation area.</li>
        <li><b>Schools:</b> England: Get Information about Schools, Department for Education, under the {OGL}. Scotland: Scottish School Roll and Locations, under the {OGL}; copyright Scottish Government, contains Ordnance Survey data © Crown copyright and database right 2026, with data from Scottish local government and Local Government Information House Limited. Wales: maintained schools data from the Welsh Government through DataMapWales, under the {OGL}. These are snapshots taken on 24 December 2026. Scottish and Welsh independent schools and Northern Ireland are not yet included. We show a school&apos;s religious character, admissions type, sixth form, nursery and boarding only where its source records them. Each school page links to its inspectorate (Ofsted, Estyn, Education Scotland). We do not show school catchment areas.</li>
        <li><b>Stations:</b> National Public Transport Access Nodes (NaPTAN), Department for Transport, under the {OGL}. A snapshot taken on 23 December 2026.</li>
        <li><b>GP surgeries, dental practices and hospitals:</b> NHS England Organisation Data Service, under the {OGL}. Snapshots taken in December 2026. The directory does not say whether a dental practice is taking new or NHS patients.</li>
      </ul>

      <h3>Broadband</h3>
      <p>Broadband coverage and speeds come from Ofcom&apos;s Connected Nations open data, under the {OGL}. Postcode figures are Ofcom&apos;s September 2022 coverage snapshot and May 2022 measured speeds, so newer networks may not be included. Council-area figures are Ofcom data for January 2026, published by the Office for National Statistics through Explore Local Statistics, under the {OGL}. Ofcom builds its coverage figures on Ordnance Survey&apos;s AddressBase data. Figures describe availability in an area, not what any one home can get; use Ofcom&apos;s broadband checker for an exact address. Fixed-line broadband only.</p>

      <h3>Council tax</h3>
      <p>Council tax charges by band for 2026/27 come from <a href="https://councildata.co.uk" rel="noopener noreferrer">CouncilData (councildata.co.uk)</a>, under the <a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener noreferrer">Creative Commons Attribution 4.0 licence</a>. Each council&apos;s figures show the date they were verified and link to the official source, such as the council itself, gov.scot or StatsWales. The figures are the council&apos;s published charges and do not include local parish or town charges unless stated. Your bill can differ, so check with your council.</p>

      <h2>Jobs</h2>
      <p>Job listings are provided by <a href="https://www.reed.co.uk" rel="noopener noreferrer">Reed</a> through its jobseeker API. Each job links to its page on reed.co.uk, where you apply. We do not check, endorse or store these jobs, and Reed is responsible for their content.</p>

      <h2>Listings and agents</h2>
      <p>Listings, photographs, floorplans and agent details are supplied by agents and landlords, who are responsible for them. See our <a href="/terms">terms of use</a>.</p>

      <h2>Re-using this data</h2>
      <p>You can get the public data above directly from the publishers under their licences. The Homeverb site, its design, its software and its selection and arrangement of information remain ours and our licensors&apos;. If you think we have used something without the right credit, email us through the <a href="/complaints">contact details</a> on that page and we will correct it.</p>
    </LegalPage>
  );
}
