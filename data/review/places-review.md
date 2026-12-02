# Place names: names for a person to check

Written by `scripts/places/build_places.py` (report only). 42,793 postal codes have an entry: 42,629 with a name and 164 with only a province or state ("in …").

## How the Canadian names were shortened

| Rule | Names |
|---|---|
| no brackets | 1,112 |
| city before the brackets | 347 |
| region before the brackets | 110 |
| assumed region before the brackets | 69 |
| fixed by hand | 8 |
| kept the name before the brackets | 6 |

## Postal codes with no GeoNames name (City line says "in <province or state>")

| Postal code | Province or state |
|---|---|
| 00601 | PR |
| 00602 | PR |
| 00603 | PR |
| 00606 | PR |
| 00610 | PR |
| 00611 | PR |
| 00612 | PR |
| 00616 | PR |
| 00617 | PR |
| 00622 | PR |
| 00623 | PR |
| 00624 | PR |
| 00627 | PR |
| 00631 | PR |
| 00636 | PR |
| 00637 | PR |
| 00638 | PR |
| 00641 | PR |
| 00646 | PR |
| 00647 | PR |
| 00650 | PR |
| 00652 | PR |
| 00653 | PR |
| 00656 | PR |
| 00659 | PR |
| 00660 | PR |
| 00662 | PR |
| 00664 | PR |
| 00667 | PR |
| 00669 | PR |
| 00670 | PR |
| 00674 | PR |
| 00676 | PR |
| 00677 | PR |
| 00678 | PR |
| 00680 | PR |
| 00682 | PR |
| 00683 | PR |
| 00685 | PR |
| 00687 | PR |
| 00688 | PR |
| 00690 | PR |
| 00692 | PR |
| 00693 | PR |
| 00694 | PR |
| 00698 | PR |
| 00703 | PR |
| 00704 | PR |
| 00705 | PR |
| 00707 | PR |
| 00714 | PR |
| 00715 | PR |
| 00716 | PR |
| 00717 | PR |
| 00718 | PR |
| 00719 | PR |
| 00720 | PR |
| 00723 | PR |
| 00725 | PR |
| 00727 | PR |
| 00728 | PR |
| 00729 | PR |
| 00730 | PR |
| 00731 | PR |
| 00735 | PR |
| 00736 | PR |
| 00738 | PR |
| 00739 | PR |
| 00740 | PR |
| 00741 | PR |
| 00745 | PR |
| 00751 | PR |
| 00754 | PR |
| 00757 | PR |
| 00765 | PR |
| 00766 | PR |
| 00767 | PR |
| 00769 | PR |
| 00771 | PR |
| 00772 | PR |
| 00773 | PR |
| 00775 | PR |
| 00777 | PR |
| 00778 | PR |
| 00780 | PR |
| 00782 | PR |
| 00783 | PR |
| 00784 | PR |
| 00786 | PR |
| 00791 | PR |
| 00794 | PR |
| 00795 | PR |
| 00802 | VI |
| 00820 | VI |
| 00830 | VI |
| 00840 | VI |
| 00850 | VI |
| 00851 | VI |
| 00901 | PR |
| 00906 | PR |
| 00907 | PR |
| 00909 | PR |
| 00911 | PR |
| 00912 | PR |
| 00913 | PR |
| 00915 | PR |
| 00917 | PR |
| 00918 | PR |
| 00920 | PR |
| 00921 | PR |
| 00923 | PR |
| 00924 | PR |
| 00925 | PR |
| 00926 | PR |
| 00927 | PR |
| 00934 | PR |
| 00949 | PR |
| 00950 | PR |
| 00951 | PR |
| 00952 | PR |
| 00953 | PR |
| 00956 | PR |
| 00957 | PR |
| 00959 | PR |
| 00960 | PR |
| 00961 | PR |
| 00962 | PR |
| 00965 | PR |
| 00966 | PR |
| 00968 | PR |
| 00969 | PR |
| 00971 | PR |
| 00976 | PR |
| 00979 | PR |
| 00982 | PR |
| 00983 | PR |
| 00985 | PR |
| 00987 | PR |
| 96799 | AS |
| 96910 | GU |
| 96913 | GU |
| 96915 | GU |
| 96916 | GU |
| 96917 | GU |
| 96928 | GU |
| 96929 | GU |
| 96950 | MP |
| 96951 | MP |
| 96952 | MP |
| L3L | ON |
| R5J | MB |
| R5L | MB |
| R5M | MB |
| R5N | MB |
| R5P | MB |
| R5R | MB |
| R5T | MB |
| S7A | SK |
| S7B | SK |
| S7C | SK |
| T6Y | AB |
| V7Z | BC |

## Fixed by hand

| FSA | GeoNames name | Shown as | Why |
|---|---|---|---|
| G0V | Saguenay-Lac-St-Jean (Alouette) | in Quebec | fixed by hand: "Alouette" could not be confirmed as a place in Saguenay-Lac-St-Jean: province fallback (Dapo 2026-12-01) |
| H0H | Reserved (Santa Claus) | in Quebec | fixed by hand: Reserved (Santa Claus): not a real place, Canada Post reserves it |
| M2M | Willowdale East (Newtonbrook) | Toronto, ON | fixed by hand: Willowdale East (Newtonbrook) is a Toronto neighbourhood |
| M3C | Don Mills South (Flemingdon Park) | Toronto, ON | fixed by hand: Don Mills South (Flemingdon Park) is a Toronto neighbourhood |
| M3K | Downsview East (CFB Toronto) | Toronto, ON | fixed by hand: Downsview East (CFB Toronto) is a Toronto neighbourhood and a former base |
| M5W | Downtown Toronto Stn A PO Boxes 25 The Esplanade (Enclave of M5E) | Toronto, ON | fixed by hand: Downtown Toronto Stn A PO Boxes: a post office box line, not a place |
| P0K | Timiskaming North (Iroquois Falls A) | Iroquois Falls, ON | fixed by hand: "Iroquois Falls A": the A is a postal suffix |
| V0T | Inside Passage and the Queen Charlottes (Queen Charlotte City) | Daajing Giids, BC | fixed by hand: Queen Charlotte City was renamed Daajing Giids in 2022 (Dapo 2026-12-01) |

## Names the rule could not settle (checked 2026-12-01: real places, kept)

The part before the brackets is neither a known city nor a marked region. Where the brackets hold one place, the name before them was treated as a region and the place in the brackets is shown; otherwise the name before the brackets is kept. Please check each one.

| FSA | GeoNames name | Shown as | Why |
|---|---|---|---|
| A0G | Northeast Newfoundland (Lewisporte) | Lewisporte, NL | assumed region before the brackets: first place in the brackets |
| B0H | Canso region (Havre Boucher) | Havre Boucher, NS | assumed region before the brackets: first place in the brackets |
| B0L | Isthmus of Chignecto (River Hébert) | River Hébert, NS | assumed region before the brackets: first place in the brackets |
| B0M | Cobequid Bay north shore (Springhill) | Springhill, NS | assumed region before the brackets: first place in the brackets |
| B0V | Digby Neck (Digby) | Digby, NS | assumed region before the brackets: first place in the brackets |
| C0A | Kings and Queens counties (Elmira) | Elmira, PE | assumed region before the brackets: first place in the brackets |
| G0A | Capitale-Nationale (Stoneham) | Stoneham, QC | assumed region before the brackets: first place in the brackets |
| G0C | Gaspésie-Sud (New Richmond) | New Richmond, QC | assumed region before the brackets: first place in the brackets |
| G0E | Gaspésie-Nord (Grande-Vallée) | Grande-Vallée, QC | assumed region before the brackets: first place in the brackets |
| G0G | Côte-Nord/Anticosti (Schefferville) | Schefferville, QC | assumed region before the brackets: first place in the brackets |
| G0H | Manicouagan (Baie-Trinité) | Baie-Trinité, QC | assumed region before the brackets: first place in the brackets |
| G0J | Gaspésie-Ouest (Causapscal) | Causapscal, QC | assumed region before the brackets: first place in the brackets |
| G0K | Bas-St-Laurent-Est (Sainte-Luce) | Sainte-Luce, QC | assumed region before the brackets: first place in the brackets |
| G0L | Bas-St-Laurent-Ouest (Trois-Pistoles) | Trois-Pistoles, QC | assumed region before the brackets: first place in the brackets |
| G0M | Région de Beauce (Saint-Prosper-De-Dorchester) | Saint-Prosper-de-Dorchester, QC | assumed region before the brackets: first place in the brackets |
| G0N | Chaudière-Sud (Disraeli) | Disraeli, QC | assumed region before the brackets: first place in the brackets |
| G0P | Centre-du-Québec-Est (Saint-Valère) | Saint-Valère, QC | assumed region before the brackets: first place in the brackets |
| G0R | Appalaches (La Pocatière) | La Pocatière, QC | assumed region before the brackets: first place in the brackets |
| G0S | Chaudière-Nord (Saint-Joseph-De-Beauce) | Saint-Joseph-de-Beauce, QC | assumed region before the brackets: first place in the brackets |
| G0T | Le Fjord (Forestville) | Forestville, QC | assumed region before the brackets: first place in the brackets |
| G0W | Région de Mistassini (Chambord) | Chambord, QC | assumed region before the brackets: first place in the brackets |
| G0X | Mauricie (Parent) | Parent, QC | assumed region before the brackets: first place in the brackets |
| G0Y | L'Erable (Nantes) | Nantes, QC | assumed region before the brackets: first place in the brackets |
| G0Z | Centre-du-Québec-Nord (Daveluyville) | Daveluyville, QC | assumed region before the brackets: first place in the brackets |
| H3C | Griffintown (Includes Île Notre-Dame & Île Sainte-Hélène) | Griffintown, QC | kept the name before the brackets (not a known city or a marked region) |
| J0A | Centre-du-Québec-Sud (Warwick) | Warwick, QC | assumed region before the brackets: first place in the brackets |
| J0B | Estrie-Est (Stanstead) | Stanstead, QC | assumed region before the brackets: first place in the brackets |
| J0C | Centre-du-Québec-Ouest (Saint-Bonaventure) | Saint-Bonaventure, QC | assumed region before the brackets: first place in the brackets |
| J0E | Estrie-Ouest (Fulford) | Fulford, QC | assumed region before the brackets: first place in the brackets |
| J0G | Bois-Francs-Nord (Odanak) | Odanak, QC | assumed region before the brackets: first place in the brackets |
| J0H | Bois-Francs-Sud (Saint-Nazaire-D'Acton) | Saint-Nazaire-d'Acton, QC | assumed region before the brackets: first place in the brackets |
| J0J | Montérégie-Est (Bedford) | Bedford, QC | assumed region before the brackets: first place in the brackets |
| J0K | Lanaudière-Nord (Saint-Esprit) | Saint-Esprit, QC | assumed region before the brackets: first place in the brackets |
| J0L | Montérégie-Nord (Saint-Antoine-Sur-Richelieu) | Saint-Antoine-sur-Richelieu, QC | assumed region before the brackets: first place in the brackets |
| J0M | Nunavik (Kuujjuaq) | Kuujjuaq, QC | assumed region before the brackets: first place in the brackets |
| J0N | Région d'Oka (Oka) | Oka, QC | assumed region before the brackets: first place in the brackets |
| J0P | Vaudreuil-Soulanges (Coteau-du-Lac) | Coteau-du-Lac, QC | assumed region before the brackets: first place in the brackets |
| J0R | Lanaudière-Sud (Prévost) | Prévost, QC | assumed region before the brackets: first place in the brackets |
| J0S | Montérégie-Ouest (Saint-Anicet) | Saint-Anicet, QC | assumed region before the brackets: first place in the brackets |
| J0T | Laurentides-Nord (Montcalm) | Montcalm, QC | assumed region before the brackets: first place in the brackets |
| J0V | Laurentides-Sud (Chénéville) | Chénéville, QC | assumed region before the brackets: first place in the brackets |
| J0W | Outaouais-Nord (Ferme-Neuve) | Ferme-Neuve, QC | assumed region before the brackets: first place in the brackets |
| J0X | Outaouais-Sud (Thurso) | Thurso, QC | assumed region before the brackets: first place in the brackets |
| J0Y | Abitibi-Témiscamingue-Est (Radisson) | Radisson, QC | assumed region before the brackets: first place in the brackets |
| J0Z | Abitibi-Témiscamingue-Ouest (Guigues) | Guigues, QC | assumed region before the brackets: first place in the brackets |
| K8B | Pembroke (Pleasant View / Fairview) | Pembroke, ON | kept the name before the brackets (not a known city or a marked region) |
| K8R | Belleville (SE Sidney Township / Avondale) | Belleville, ON | kept the name before the brackets (not a known city or a marked region) |
| L0G | Ontario Centre (Queensville) | Queensville, ON | assumed region before the brackets: first place in the brackets |
| N0A | West Haldimand (Port Dover) | Port Dover, ON | assumed region before the brackets: first place in the brackets |
| N0B | Wellington (Elora) | Elora, ON | assumed region before the brackets: first place in the brackets |
| N0E | Brant and Norfolk (Waterford) | Waterford, ON | assumed region before the brackets: first place in the brackets |
| N0G | Huron (Wingham) | Wingham, ON | assumed region before the brackets: first place in the brackets |
| N0J | Oxford (Norwich) | Norwich, ON | assumed region before the brackets: first place in the brackets |
| N0L | Elgin (Dorchester) | Dorchester, ON | assumed region before the brackets: first place in the brackets |
| N0M | Middlesex (Clinton) | Clinton, ON | assumed region before the brackets: first place in the brackets |
| N0N | Lambton (Forest) | Forest, ON | assumed region before the brackets: first place in the brackets |
| N0P | Kent (Blenheim) | Blenheim, ON | assumed region before the brackets: first place in the brackets |
| N8V | Tecumseh (YQG) | Tecumseh, ON | kept the name before the brackets (not a known city or a marked region) |
| P0B | Nipissing South (Utterson) | Utterson, ON | assumed region before the brackets: first place in the brackets |
| P0H | Nipissing North (Callander) | Callander, ON | assumed region before the brackets: first place in the brackets |
| P0J | Timiskaming South (Temiskaming Shores) | Temiskaming Shores, ON | assumed region before the brackets: first place in the brackets |
| P0P | Manitoulin (Little Current) | Little Current, ON | assumed region before the brackets: first place in the brackets |
| P0R | Algoma Southwest (Blind River) | Blind River, ON | assumed region before the brackets: first place in the brackets |
| R0C | North Interlake (Stonewall) | Stonewall, MB | assumed region before the brackets: first place in the brackets |
| R0H | South Interlake (MacGregor) | MacGregor, MB | assumed region before the brackets: first place in the brackets |
| R0J | Riding Mountain (Neepawa) | Neepawa, MB | assumed region before the brackets: first place in the brackets |
| T0L | Kananaskis Country (Claresholm) | Claresholm, AB | assumed region before the brackets: first place in the brackets |
| T0V | Remote Northeast (Fitzgerald) | Fitzgerald, AB | assumed region before the brackets: first place in the brackets |
| V0H | South Okanagan (Summerland) | Summerland, BC | assumed region before the brackets: first place in the brackets |
| V0J | Omineca and Yellowhead (Smithers) | Smithers, BC | assumed region before the brackets: first place in the brackets |
| V0K | Cariboo and West Okanagan (100 Mile House) | 100 Mile House, BC | assumed region before the brackets: first place in the brackets |
| V0L | Chilcotin (Alexis Creek) | Alexis Creek, BC | assumed region before the brackets: first place in the brackets |
| V0X | Similkameen (Hope) | Hope, BC | assumed region before the brackets: first place in the brackets |
| V3M | New Westminster Southwest (Includes Annacis Island) | New Westminster, BC | kept the name before the brackets (not a known city or a marked region) |
| V7B | Richmond (Sea Island / YVR) | Richmond, BC | kept the name before the brackets (not a known city or a marked region) |
