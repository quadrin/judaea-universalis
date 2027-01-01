// Chapter-specific decisions. Rules and prices are shared by the UI and sim.
const action = (name, icon, target, cost, desc, extra = {}) => ({ name, icon, target, cost, desc, ...extra });
export const CHAPTER_ACTIONS = {
  direct_rule: action('Appoint a royal governor', 'scroll', 'province', { gold: 60, gov: 40 }, 'Reduce autonomy by 15 points. City charters and military districts must be integrated through their idea group first.'),
  capital: action('Establish a royal capital', 'temple', 'province', { gold: 300, gov: 60 }, 'An 18-month project costing 2 talents/month. Completion moves the capital here and reduces administrative costs by 10%.', { months: 18, upkeep: 2 }),
  tribute_cash: action('Negotiate cash tribute', 'coins', 'patron', { infl: 30 }, 'For 36 months, pay 10% of domestic revenue to a stronger patron. Receive 100 talents and recognition as a protected court; independent foreign wars require ending the agreement.'),
  tribute_troops: action('Negotiate military service', 'helmet', 'patron', { infl: 30 }, 'For 36 months, supply 150 manpower/month and 5% of domestic revenue. Receive 100 talents; fulfilling service earns self-government rights.'),
  earn_rights: action('Petition for greater autonomy', 'scroll', 'none', { infl: 60 }, 'After 12 paid months and 30 patron standing, negotiate a lower tribute rate. A second petition after another year and 40 standing restores independent diplomacy. Imperial administration improves standing; keeping occupied revenue reduces it.'),
  pledge: action('Secure an independence pledge', 'dove', 'partner', { gold: 40, infl: 30 }, 'A willing fellow subject or enemy of your overlord pledges support for 24 months. It joins only if it is still willing when you rise.'),
  rise: action('Call the pledged uprising', 'swords', 'none', { mar: 30 }, 'Declare independence from your actual overlord and invite pledged supporters. Their current strength, relations and wars determine whether they honor the pledge.'),
  restore_farms: action('Restore farms', 'grain', 'province', { gold: 70, gov: 20 }, 'Six months and 1 talent/month. Restore one production development; rebuilding suspends under enemy occupation.', { months: 6, upkeep: 1 }),
  restore_towns: action('Rebuild administration', 'bricks', 'province', { gold: 100, gov: 30 }, 'Nine months and 2 talents/month. Restore one tax development and reduce autonomy by 10 points.', { months: 9, upkeep: 2 }),
  resettle: action('Fund returning households', 'spears', 'province', { gold: 90, infl: 25 }, 'Twelve months and 1 talent/month. Add one manpower development and reduce local unrest for five years.', { months: 12, upkeep: 1 }),
  network: action('Organize local supporters', 'flag', 'province', { gold: 60, infl: 25 }, 'Three months and 1 talent/month. Local supporters store recruits and supply armies here. Occupation suppresses the network over time.', { months: 3, upkeep: 1 }),
  regulars: action('Professionalize the army', 'helmet', 'none', { gold: 220, mar: 70 }, 'Twelve months and 3 talents/month. Each reform adds 3% discipline and 10% reinforcement speed, but increases army maintenance by 12% and upsets local commanders. Three reforms are possible.', { months: 12, upkeep: 3 }),
  court_house: action('Secure a house’s backing', 'laurel', 'estate', { gold: 70, infl: 30 }, 'Bind an estate to the claimant for five years: gain 15 approval and 1,000 recruits, but owe 1 talent/month. Breaking support or failing to pay costs legitimacy and approval.'),
  patron_silver: action('Seek a patron’s silver', 'coins', 'patron', { infl: 40 }, 'Receive 180 talents from the patron’s own treasury. For 36 months, owe 10% of revenue and independent-war restrictions. Rival patrons cannot be combined.'),
  patron_troops: action('Seek a patron’s troops', 'spears', 'patron', { infl: 40 }, 'The patron transfers 2,000 manpower to your recruitment pool. For 36 months, owe 10% of revenue and independent-war restrictions.'),
  patron_recognition: action('Seek recognition of the crown', 'laurel', 'patron', { gold: 60, infl: 40 }, 'Secure the patron’s backing and 10 legitimacy, with a 36-month tribute obligation. A rival patron cannot back you simultaneously.'),
  end_patron: action('Renounce the patron agreement', 'xmark', 'none', {}, 'End contractual tribute and restrictions. Breaking an unexpired agreement costs 15 legitimacy, 40 relations and the patron’s backing. An actual overlord must still be defeated in an independence war.'),
  requisition: action('Requisition provincial stores', 'grain', 'province', { mar: 20 }, 'Gain 35 talents and 500 manpower now. Local tax and production fall by 25% and unrest rises for two years. The same province cannot be requisitioned again during that time.'),
  council_tax: action('Vote an emergency war tax', 'coins', 'none', { infl: 30 }, 'During war, collect 80 talents. Lose 8 legitimacy and face 18 months of national unrest. The council cannot repeat the vote for 18 months.'),
  depot: action('Prepare a hidden depot', 'granary', 'province', { gold: 90, mar: 25, manpower: 1000 }, 'Six months and 2 talents/month. Reserve 1,000 recruits and six months of field supplies here. Occupation gradually exposes and destroys the depot.', { months: 6, upkeep: 2 }),
  draw_reserves: action('Release local reserves', 'spears', 'province', {}, 'Transfer a controlled depot or support network’s stored recruits into the national pool. The reserve must rebuild before it can be drawn again.'),
  tolerance: action('Guarantee local worship', 'altar', 'province', { infl: 30 }, 'Protect the province’s existing worship: −2 unrest and +10% production, but −20% local tax. Its religious estate approves; court hardliners lose approval.'),
  religious_uniformity: action('Enforce the court’s religious law', 'scroll', 'province', { gov: 30 }, 'Replace local worship guarantees with +15% tax and +2 unrest. Conversion still uses the existing conversion action; this policy never changes religion instantly.'),
  local_administration: action('Appoint local administrators', 'scroll', 'occupation', { gold: 40, gov: 25 }, 'Administer occupied enemy territory: collect up to 2 talents/month from its owner, but lose 1 patron standing/month. The agreement survives a normal cession to your realm.'),
  imperial_administration: action('Recognize imperial administrators', 'temple', 'occupation', { infl: 20 }, 'Leave occupied revenue to the owner and earn 1 patron standing/month while holding the province. Occupation and sovereignty still change only through war and peace.'),
  mobilize_limited: action('Call limited mobilization', 'helmet', 'none', { gold: 50, mar: 25 }, 'Raise manpower capacity by 25% and monthly recovery by 25%. Civilian revenue falls 10%; military maintenance rises 10%. Mobilization can change every six months.'),
  mobilize_full: action('Call full mobilization', 'spears', 'none', { gold: 100, mar: 40 }, 'Raise manpower capacity by 50% and monthly recovery by 50%. Civilian revenue falls 25%; military maintenance rises 25%. Mobilization can change every six months.'),
  demobilize: action('Return reserves to civilian work', 'grain', 'none', {}, 'Restore civilian revenue and normal manpower recovery. Existing soldiers remain in their regiments; demobilization does not create or destroy manpower.'),
  order_arms: action('Order an arms shipment', 'ship', 'port', { gold: 100, infl: 20 }, 'Pay a willing foreign supplier 100 talents for equipment for four regiments, arriving in three months through this port. Blockade, war or embargo stalls delivery; six stalled months cancel it with a half refund. Equipment shortens the next four land recruitment orders by one month.'),
};
const profile = (title, summary, actions) => ({ title, summary, actions: actions.split(' ') });
export const CHAPTER_STRATEGIES = {
  '931bce': profile('Consolidating the divided kingdom', 'Choose a capital and royal administration. Provincial charters develop through Federated Rule.', 'direct_rule capital'),
  '732bce': profile('Tribute and independence', 'Trade service for autonomy, then decide whether pledged allies make an independence war viable.', 'tribute_cash tribute_troops earn_rights pledge rise'),
  '597bce': profile('Reconstruction and self-government', 'Rebuild provincial capacity while negotiating the obligations that keep your state standing.', 'restore_farms restore_towns resettle tribute_troops earn_rights'),
  '167bce': profile('From local bands to a kingdom', 'Build provincial support networks, then pay the political and financial cost of a regular army.', 'network draw_reserves regulars direct_rule'),
  '67bce': profile('The struggle for Judaea', 'Secure houses and foreign patrons, settle the succession, then consolidate the realm you actually won.', 'court_house patron_silver patron_troops patron_recognition earn_rights end_patron regulars capital'),
  '66ce': profile('The war council', 'Emergency taxes, requisitions and army reforms sustain the revolt at a political cost. Regional commands develop through Military Colonies.', 'requisition council_tax regulars'),
  '115ce': profile('A host before a state', 'The army is the country until it stops. Requisition on the march, carry a network with you, and turn to direct taxes only once there is ground worth assessing.', 'requisition network draw_reserves council_tax'),
  '132ce': profile('A prepared resistance', 'Invest in reserves before the front reaches them. Networks survive occupation briefly; depots need protection.', 'depot network draw_reserves regulars'),
  '351ce': profile('The imperial opening', 'Watch the empire’s other military commitments and choose between local government, recognition and independence at the peace table.', 'network requisition regulars'),
  '529ce': profile('A coalition of towns', 'Local worship guarantees and provincial supporters shape the coalition. Municipal charters develop through Federated Rule.', 'tolerance religious_uniformity direct_rule network'),
  '614ce': profile('A useful ally, a lasting state', 'Choose who administers occupied ground and turn service to a patron into guarantees of autonomy.', 'patron_troops patron_silver earn_rights end_patron local_administration imperial_administration'),
  '1948ce': profile('Mobilization and military supply', 'Balance civilian production against reserve mobilization, and protect the ports that receive equipment.', 'mobilize_limited mobilize_full demobilize order_arms'),
};
// Old saves retain these keys; new orders use the national paths exclusively.
export const FOLDED_CHAPTER_ACTIONS = {
  levy_charter: 'Federated Rule', tax_charter: 'Federated Rule', municipal_charter: 'Federated Rule',
  regional_command: 'Military Colonies', unified_command: 'Military Colonies',
};
export function chapterStrategyProfile(id) {
  const p = CHAPTER_STRATEGIES[id === '40bce' ? '67bce' : id];
  return p ? { ...p, actions: p.actions.filter(key => !FOLDED_CHAPTER_ACTIONS[key]) } : null;
}
