import {solutions, KNOWLEDGE_VERSION} from './knowledge.mjs';
export const DECISION_VERSION='simulation-workflow-3';

export function demoMapping(c) {
  const text = [c.subject,c.message,c.context,...c.attachments.map(a=>a.text||'')].join(' ').toLowerCase();
  const issues=[];
  if (/doppelt|zweimal|duplicate|twice|double.charg/.test(text)) issues.push({category:'duplicate_charge',description:'Mögliche doppelte Belastung einer Zusatzleistung'});
  if (/verspät|annullier|cancel|delay|entschädigung/.test(text) && /flug|flight/.test(text)) issues.push({category:'disruption',description:'Flugstörung / mögliche Entschädigung'});
  if (/verlor|beschädig|kaputt|lost|damaged|broken|torn|nicht angekommen/.test(text) && /gepäck|koffer|baggage|luggage|\bbags?\b|\bsuitcase\b/.test(text)) issues.push({category:'baggage',description:'Gepäckunregelmäßigkeit'});
  if (!issues.some(i=>i.category==='duplicate_charge') && /sitzplatz|seat/.test(text)) issues.push({category:'seat',description:'Abweichung bei der Sitzplatzreservierung'});
  if (!issues.length) issues.push({category:'other',description:'Anliegen benötigt fachliche Einordnung'});
  const solution=solutions.find(s=>s.category===issues[0].category);
  return {summary:c.subject,issues,solutionId:solution?.id||null,evidenceGaps:[],conflicts:[],uncertain:issues.some(i=>i.category==='other'),rationale:'Lokale Stichwort-Zuordnung für die Demo. Keine LLM-Auswertung und keine vollständige semantische Prüfung.', extractedFacts:[],paymentEvidence:c.inputReading?.paymentEvidence||[]};
}

export function decide(c, mapping, mode, catalog=solutions) {
  const solution=catalog.find(s=>s.id===mapping.solutionId);
  const reasons=[], missing=[], checks=[];
  const add=(label,ok)=>{checks.push({label,ok});return ok;};
  if (!add('Ein klar identifiziertes Anliegen',mapping.issues.length===1)) reasons.push('Mehrere Anliegen: vollständigen Fall gemeinsam an Spezialisten übergeben.');
  if (!add('Gesamter Fall manuell gesichtet',c.scopeConfirmed)) missing.push('Alle Anliegen und Belege durch einen Menschen sichten und bestätigen.');
  if (c.linked) reasons.push('Verknüpfte Beschwerde vorhanden.');
  if(c.conflict||mapping.conflicts.length) reasons.push('Widersprüchliche Angaben oder Belege: '+mapping.conflicts.join('; '));
  if(c.exception) reasons.push('Eine Richtlinienausnahme liegt vor.');
  if(mapping.uncertain) reasons.push('Die Zuordnung ist unklar.');
  if(!solution||solution.category!==mapping.issues[0]?.category) reasons.push('Keine passende Lösung in der Wissensbasis.');
  if(mode==='demo' && c.attachments.some(a=>a.data)) reasons.push('PDFs und Bilder wurden im Demo-Modus nicht gelesen.');
  missing.push(...mapping.evidenceGaps);
  if(solution?.category==='duplicate_charge') {
    if(!add('Buchung und Referenz geprüft',c.bookingVerified&&!!c.booking)) missing.push('Buchungsbestätigung prüfen.');
    if(!add('Vorherige Erstattungen geprüft',c.refundChecked)) missing.push('Vorherige Erstattungen prüfen.');
    if(c.priorRefund) reasons.push('Bereits erfolgte Erstattung muss abgeglichen werden.');
    const p=c.payments;
    if(!add('Zwei bestätigte Zahlungsvorgänge',p.length===2&&p.every(t=>t.settled))) {
      if(p.length>2) reasons.push('Mehr als zwei Zahlungen erfordern eine Abstimmung.');
      else missing.push('Zwei unterschiedliche, bestätigte Zahlungsbelege erfassen.');
    }
    if(p.length===2) {
      const [a,b]=p;
      const match=a.id!==b.id && a.booking===c.booking && b.booking===c.booking && a.service===b.service && a.amount===b.amount && a.amount===c.amount && a.currency===b.currency && a.currency===c.currency;
      if(!add('Leistung, Buchung und Beträge stimmen überein',match)) reasons.push('Die Zahlungen belegen keine eindeutige doppelte Belastung.');
    }
    if(c.currency!=='EUR') reasons.push('Die Demo-Regel unterstützt ausschließlich EUR.');
  } else if(solution) {
    reasons.push('Diese Kategorie benötigt fachliche Prüfung; die Quelle enthält Orientierung, keine ausführbare Freigaberegel.');
  }
  if(mode==='live' && !solution?.approved) reasons.push('Für diese Lösung ist keine intern freigegebene Richtlinie hinterlegt.');
  const route=reasons.length?'specialist':missing.length?'missing':'ready';
  return {route,reasons:[...new Set(reasons)],missing:[...new Set(missing)],checks,solutionId:solution?.id||null,sourceIds:solution?[solution.id]:[],knowledgeVersion:KNOWLEDGE_VERSION,amount:route==='ready'?c.amount:null,currency:c.currency,requiresReview:true};
}

export function isSimpleBagDamage(c){
  const mapping=demoMapping(c);
  return mapping.issues.length===1&&mapping.issues[0].category==='baggage'&&/beschädig|kaputt|damaged|broken|torn/i.test(c.message)&&!c.linked&&!c.conflict&&!c.exception;
}

export function workflowDecision(c,mapping,mode){
  // Simulation policies govern the prototype inbox, independently of the LLM mode.
  // They never authorize an external payment or mark source facts as verified.
  const solution=solutions.find(s=>s.id===mapping.solutionId)||(mapping.solutionId===null&&mapping.issues.length===1&&!mapping.uncertain?solutions.find(s=>s.category===mapping.issues[0].category):undefined),reasons=[],checks=[];
  const damageIntake=solution?.category==='baggage'&&isSimpleBagDamage(c);
  const missing=solution?.category==='duplicate_charge'||damageIntake?[]:mapping.evidenceGaps.filter(g=>!/intern|manuell.*prüf|richtlinie|policy|ledger|freigabe/i.test(g));
  const check=(label,ok)=>{checks.push({label,ok:!!ok});return ok;};
  if(!check('Ein eindeutig zugeordnetes Anliegen',mapping.issues.length===1&&!mapping.uncertain))reasons.push('Mehrere oder unklare Anliegen gemeinsam fachlich prüfen.');
  if(!check('Passende Demo-Regel vorhanden',solution&&solution.category===mapping.issues[0]?.category))reasons.push('Keine passende Demo-Regel vorhanden.');
  if(c.linked||c.exception||c.conflict||mapping.conflicts.length)reasons.push(...mapping.conflicts,...[c.linked?'Verknüpfter Fall.':'',c.exception?'Richtlinienausnahme.':'',c.conflict?'Widersprüchliche Falldaten.':''].filter(Boolean));
  if(mode==='demo'&&!damageIntake&&c.attachments.some(a=>a.data))reasons.push('PDFs und Bilder wurden ohne Live-KI nicht gelesen.');
  if(c.priorRefund)reasons.push('Eine frühere Erstattung muss fachlich abgeglichen werden.');
  if(!damageIntake&&!check('Buchungsreferenz vorhanden',!!c.booking))missing.push('Ihre Buchungsnummer oder Buchungsbestätigung');
  let amount=null,currency=c.currency;
  if(solution?.category==='duplicate_charge'){
    const allowedSources=new Set(['Kundennachricht',...c.attachments.map(a=>a.name)]);
    const evidence=c.demo?c.payments.filter(p=>p.settled):mapping.paymentEvidence||[];
    if(!c.demo&&evidence.some(p=>!allowedSources.has(p.source)))reasons.push('Die Quellen der Zahlungsangaben sind nicht nachvollziehbar.');
    if(!check('Zwei unterschiedliche Zahlungsvorgänge belegt',evidence.length===2)){
      if(evidence.length>2)reasons.push('Mehr als zwei Zahlungen erfordern eine Abstimmung.');
      else missing.push('Belege für beide Belastungen mit unterschiedlichen Transaktionsnummern, Buchung, Leistung, Betrag und Währung');
    }
    if(evidence.length===2){
      const [a,b]=evidence;
      const match=a.id&&a.id!==b.id&&a.booking===c.booking&&b.booking===c.booking&&a.service===b.service&&a.amount===b.amount&&a.amount>0&&a.currency===b.currency;
      if(!check('Buchung, Leistung und Beträge stimmen überein',match))reasons.push('Die Zahlungsangaben belegen keine eindeutige doppelte Belastung.');
      if(match){amount=a.amount;currency=a.currency;if(a.currency!=='EUR'||a.amount>500)reasons.push('Außerhalb der Demo-Regel: höchstens 500 EUR.');}
    }
  }
  if(missing.length&&(c.workflow?.informationRequests||0)>=3)reasons.push('Nach drei Rückfragen fehlen weiterhin notwendige Angaben. Bitte den Fall persönlich klären.');
  const route=reasons.length?'specialist':missing.length?'missing':'ready';
  return {version:DECISION_VERSION,execution:'simulation',action:route==='missing'?'request_information':damageIntake?'damaged_bag_acknowledgement':solution?.category==='duplicate_charge'?'refund_proposal':'acknowledge',route,reasons:[...new Set(reasons)],missing:[...new Set(missing)],checks,solutionId:solution?.id||null,sourceIds:solution?[solution.id]:[],knowledgeVersion:KNOWLEDGE_VERSION,amount:route==='ready'?amount:null,currency,requiresReview:route==='specialist'};
}

export function templateDraft(c,d) {
  const english=c.language==='en';
  const amount=new Intl.NumberFormat(english?'en-GB':'de-DE',{style:'currency',currency:d.currency}).format(d.amount??c.amount);
  let paragraph;
  if(d.route==='ready'&&d.action==='damaged_bag_acknowledgement')paragraph=english?'We are sorry that your bag was damaged. We have recorded your baggage damage report. Please keep the damaged bag, your baggage tag and any photos of the damage so they are available for assessment. This acknowledgement does not confirm a reimbursement amount.':'Es tut uns leid, dass Ihr Gepäck beschädigt wurde. Wir haben Ihre Schadensmeldung erfasst. Bitte bewahren Sie das beschädigte Gepäckstück, Ihren Gepäckanhänger und vorhandene Fotos des Schadens für die weitere Prüfung auf. Diese Eingangsbestätigung enthält noch keine Zusage eines Erstattungsbetrags.';
  else if(d.route==='ready'&&d.action==='acknowledge')paragraph=english?'We have recorded your information and supporting documents. This response confirms receipt of your request; it does not confirm any refund or compensation.':'Wir haben Ihre Angaben und Unterlagen zu Ihrem Anliegen erfasst. Diese Antwort bestätigt den Eingang; sie enthält noch keine Zusage einer Erstattung oder Entschädigung.';
  else if(d.route==='ready') paragraph=english?`Our review indicates a duplicate charge of ${amount}. We propose refunding one charge, subject to final approval and payment processing. No refund has been issued at this stage.`:`Unsere Prüfung deutet auf eine doppelte Belastung von ${amount} hin. Wir schlagen vor, eine der beiden Zahlungen zu erstatten. Dies steht noch unter dem Vorbehalt der abschließenden Freigabe und Zahlungsabwicklung. Eine Erstattung ist bisher nicht erfolgt.`;
  else if(d.route==='missing') paragraph=english?'To assess your request, we still need additional booking or payment evidence. Please send the available booking confirmation and both payment receipts. We will review them before deciding on your request.':'Damit wir Ihr Anliegen abschließend prüfen können, benötigen wir noch ergänzende Buchungs- oder Zahlungsnachweise. Bitte senden Sie uns die verfügbaren Buchungsunterlagen und beide Zahlungsbelege. Anschließend prüfen wir Ihr Anliegen erneut.';
  else paragraph=english?'Your request requires a detailed review by our specialist team. We will keep all of your concerns together for this review. We cannot confirm a refund or compensation at this stage.':'Ihr Anliegen erfordert eine vertiefte fachliche Prüfung. Dabei berücksichtigen wir alle von Ihnen geschilderten Punkte gemeinsam. Eine Erstattung oder Entschädigung können wir Ihnen zu diesem Zeitpunkt noch nicht bestätigen.';
  return {subject:english?`Your request${c.booking?' · '+c.booking:''}`:`Ihr Anliegen${c.booking?' · '+c.booking:''}`,body:english?`Hello ${c.name},\n\nThank you for contacting us about “${c.subject}”. We are sorry for the inconvenience.\n\n${paragraph}\n\nKind regards,\nCondor Customer Care`:`Guten Tag ${c.name},\n\nvielen Dank für Ihre Nachricht zu „${c.subject}“. Es tut uns leid, dass Ihnen Unannehmlichkeiten entstanden sind.\n\n${paragraph}\n\nFreundliche Grüße\nIhr Condor Customer Care Team`};
}
