# -*- coding: utf-8 -*-
"""Step 2 intermediate output: measure specification for every KPI (which input fields form each measure, how it is
scored, and which dashboard template applies). Field names refer to the labels in kpi_values.json.

kinds:
  ratio        num/den x 100 (%)                       comp         (1 - num/den) x 100 (%)
  ratio_target num/den x 100 vs target %  (dir hi/lo)  value_target actual field vs target field (dir hi/lo, native unit)
  reduction    (a-b)/a x 100 vs target %                gain         (b-a)/a x 100 vs target %
  time         total/count vs target (lower is better)  avail        (total-down)/total x 100 (%)
  scores       weighted sub-scores (pts)                survey       total/n vs scale max -> %
  accuracy     (1-|est-actual|/actual) x 100            points       field / max x 100
  risk         likelihood x impact heat map             confusion    TP TN FP FN -> accuracy, recall
  checklist    obtained/total -> BGC grade
"""

M = {
 'GOV-01': ('T1', [
   dict(k='ratio', label='R1 Linked systems', num='Linked systems (completed)', den='Target systems to link', w=0.40),
   dict(k='ratio', label='R2 Data collection', num='Normal data collection hours', den='Total operation hours', w=0.30),
   dict(k='ratio', label='R3 Auto-control', num='Auto-control success count', den='Auto-control attempt count', w=0.30)]),
 'GOV-02': ('T1', [
   dict(k='ratio', label='R1 Std API interfaces', num='Std API-applied interfaces', den='Total interfaces', w=0.40),
   dict(k='ratio', label='R2 Std schema datasets', num='Std schema-applied datasets', den='Total datasets', w=0.40),
   dict(k='ratio', label='R3 Metadata registered', num='Metadata-registered datasets', den='Total datasets', w=0.20)]),
 'GOV-03': ('T1', [
   dict(k='ratio', label='R1 Controls met', num='Security controls met', den='Total security controls', w=0.50),
   dict(k='ratio', label='R2 Patches on time', num='Patches processed on time', den='Target patch count', w=0.30),
   dict(k='comp', label='R3 Incident-free rate', num='Security incident count', den='Total security event count', w=0.20)]),
 'GOV-04': ('T1', [
   dict(k='ratio', label='R1 BIM-linked', num='BIM-linked equipment', den='Managed equipment (target)', w=0.40),
   dict(k='ratio', label='R2 Real-time synced', num='Real-time sensor-synced equipment', den='Linked equipment', w=0.40),
   dict(k='ratio', label='R3 Simulation decisions', num='Simulation-based decisions', den='Total operational decisions', w=0.20)]),
 'GOV-05': ('T4', [
   dict(k='checklist', label='Checklist attainment', num='SE 22/2024 checklist points obtained', den='Checklist total points (1,920)', w=1.0)]),
 'GOV-06': ('T1', [
   dict(k='ratio', label='R1 Online processing', num='Online-processed cases', den='Total administrative cases', w=0.40),
   dict(k='ratio', label='R2 On-time processing', num='On-time processed cases', den='Total applications', w=0.30),
   dict(k='points', label='R3 User satisfaction', num='User satisfaction avg', den='Max score', w=0.30)]),
 'GOV-07': ('T1', [
   dict(k='ratio', label='R1 Data-driven decisions', num='Data-analytics-based decisions', den='Total operational decisions', w=0.40),
   dict(k='ratio', label='R2 AI models in production', num='AI models in production', den='Planned AI models', w=0.30),
   dict(k='ratio', label='R3 AI accuracy', num='Correct AI predictions', den='Total AI predictions', w=0.30)]),
 'GOV-08': ('T4', [
   dict(k='scores', label='ESG score (E 0.4 / S 0.3 / G 0.3)', items=[('E', 'Environmental (E) score', 0.4), ('S', 'Social (S) score', 0.3), ('G', 'Governance (G) score', 0.3)], w=0.70),
   dict(k='ratio', label='Disclosure rate', num='ESG indicators disclosed', den='ESG indicators required (GRI etc.)', w=0.30)]),
 'ENE-01': ('T2', [dict(k='value_target', label='EUI', actual='[calc] EUI (actual)', target='Target EUI', dir='lo', w=1.0)]),
 'ENE-02': ('T2', [dict(k='reduction', label='Energy savings rate', a='Baseline-year energy use', b='Eval-year energy use', target='Target savings rate (2045: 60%)', w=1.0)]),
 'ENE-03': ('T1', [dict(k='ratio', label='Data collection rate', num='Normally collected data count', den='Scheduled data count', w=1.0)]),
 'ENE-04': ('T1', [
   dict(k='ratio', label='R1 EMS-linked', num='EMS-linked equipment', den='Target equipment to link', w=0.40),
   dict(k='ratio', label='R2 Alarms resolved', num='Energy alarms resolved on time', den='Energy alarms raised', w=0.30),
   dict(k='ratio', label='R3 Reports issued', num='Energy reports issued', den='Planned reports', w=0.30)]),
 'ENE-05': ('T2', [dict(k='value_target', label='Load reduction', actual='[calc] Load reduction', target='Committed reduction', dir='hi', w=1.0)]),
 'ENE-06': ('T2', [dict(k='ratio_target', label='Renewable share', num='Renewable generated/used', den='Total energy use', target='Target renewable share', dir='hi', w=1.0)]),
 'ENE-07': ('T2', [dict(k='value_target', label='Emission intensity', actual='[calc] Emission intensity', target='Target emission intensity', dir='lo', w=1.0)]),
 'ENE-08': ('T2', [dict(k='ratio_target', label='Net-zero achievement', num=['On-site renewable generation', 'Off-site renewable procurement (PPA/REC)'], den='Total energy use', target=100, dir='hi', w=1.0)]),
 'ENE-09': ('T2', [
   dict(k='accuracy', label='Forecast accuracy', est='Forecast energy use', actual='Actual energy use', w=0.5),
   dict(k='reduction', label='Optimization savings', a='Baseline energy use', b='Optimized energy use', target='Target optimization savings rate', w=0.5)]),
 'ENE-10': ('T2', [
   dict(k='comp', label='Non-vulnerable households', num='Households over burden threshold', den='Total households', w=0.5),
   dict(k='ratio_target', label='Energy cost burden', num='Annual energy bill', den='Annual household income', target='Target cost-burden ratio', dir='lo', w=0.5)]),
 'INF-01': ('T1', [
   dict(k='ratio', label='R1 BAS-linked', num='BAS-linked equipment', den='Automation target equipment', w=0.50),
   dict(k='ratio', label='R2 Auto-control hours', num='Auto-control normal operation hours', den='Total operation hours', w=0.50)]),
 'INF-02': ('T2', [
   dict(k='ratio', label='Setpoint compliance', num='Comfort-range maintained hours', den='Total HVAC operation hours', w=0.5),
   dict(k='value_target', label='HVAC efficiency (COP)', actual='[calc] HVAC efficiency (COP)', target='Target COP', dir='hi', w=0.5)]),
 'INF-03': ('T1', [
   dict(k='ratio', label='R1 Auto-control rate', num='Sensor-linked lighting circuits', den='Total lighting circuits', w=0.5),
   dict(k='ratio', label='R2 Illuminance compliance', num='Illuminance-met measurements', den='Total illuminance measurements', w=0.5)]),
 'INF-04': ('T2', [
   dict(k='reduction', label='Water savings', a='Baseline use', b='Current use', target='Target savings rate', w=0.5),
   dict(k='value_target', label='Per-capita water use', actual='[calc] Per-capita water use', target='Target per-capita water', dir='lo', w=0.5)]),
 'INF-05': ('T1', [
   dict(k='ratio', label='R1 Proper treatment', num='Properly treated', den='Waste generated', w=0.5),
   dict(k='ratio', label='R2 Recycling', num='Recycled', den='Waste generated', w=0.5)]),
 'INF-06': ('T2', [
   dict(k='value_target', label='Bandwidth', actual='Measured bandwidth', target='Target bandwidth', dir='hi', w=0.5),
   dict(k='value_target', label='Latency', actual='Average latency', target='Allowed latency', dir='lo', w=0.5)]),
 'INF-07': ('T3', [
   dict(k='avail', label='Data system availability', total='Data systems (server/storage/platform) operation hours', down='Data systems downtime hours', w=1/3),
   dict(k='ratio_target', label='Storage headroom', num='Free storage', den='Total storage', target='Target storage headroom', dir='hi', w=1/3),
   dict(k='ratio', label='Processing success', num='Successful processing', den='Total processing', w=1/3)]),
 'INF-08': ('T2', [
   dict(k='ratio', label='Predictive accuracy', num='Correct predictions', den='Total predictions', w=0.5),
   dict(k='reduction', label='Failure reduction', a='Baseline-period failures', b='Eval-period failures', target='Target failure reduction rate', w=0.5)]),
 'INF-09': ('T2', [
   dict(k='points', label='Asset condition', num='Asset condition score', den=100, w=0.5),
   dict(k='value_target', label='Life cycle cost', actual='[calc] Life Cycle Cost (LCC)', target='Target LCC (budget)', dir='lo', w=0.5)]),
 'INF-10': ('T1', [
   dict(k='ratio', label='R1 Sync rate', num='Real-time synced assets', den='Managed assets', w=0.5),
   dict(k='ratio', label='R2 Model fidelity', num='Matched attributes', den='Verified attributes', w=0.5)]),
 'INF-11': ('T3', [
   dict(k='avail', label='Physical infra availability', total='Physical infrastructure (switchgear/UPS/network) operation hours', down='Physical infrastructure downtime hours', w=0.6),
   dict(k='value_target', label='MTTR', actual='[calc] MTTR (mean time to repair)', target='Target recovery time', dir='lo', w=0.4)]),
 'LIV-01': ('T1', [dict(k='ratio', label='IAQ compliance', num='Standard-met measurements', den='Total measurements', w=1.0)]),
 'LIV-02': ('T1', [
   dict(k='ratio', label='R1 CO2 compliance', num='CO₂ ≤1,000ppm measurements', den='Total CO₂ measurements', w=0.5),
   dict(k='ratio', label='R2 Ventilation recovery', num='Recovered within target time', den='Exceedance count', w=0.5)]),
 'LIV-03': ('T4', [dict(k='scores', label='IEQ sub-scores', items=[('IAQ', 'IAQ score', 0.25), ('Thermal', 'Thermal comfort score', 0.25), ('Lighting', 'Lighting score', 0.20), ('Acoustic', 'Acoustic score', 0.15), ('Satisfaction', 'User satisfaction score', 0.15)], w=1.0)]),
 'LIV-04': ('T1', [
   dict(k='ratio', label='R1 Water quality compliance', num='Pass inspection items', den='Total inspection items', w=0.5),
   dict(k='ratio', label='R2 Accessibility', num='Occupants within access distance', den='Total occupants', w=0.5)]),
 'LIV-05': ('T4', [
   dict(k='survey', label='Sanitation satisfaction', total='Sanitation survey total', n='Respondents', scale='Survey scale max (5 for a 5-point scale)', w=0.5),
   dict(k='ratio', label='Cleaning compliance', num='Completed cleanings', den='Planned cleanings', w=0.5)]),
 'LIV-06': ('T1', [
   dict(k='ratio', label='R1 Touchless use rate', num='Touchless service uses', den='Total service uses', w=0.5),
   dict(k='ratio', label='R2 Touchless coverage', num='Touchless-enabled fixtures (access, lift call, sanitary)', den='Fixtures eligible for touchless', w=0.5)]),
 'LIV-07': ('T4', [
   dict(k='survey', label='User satisfaction', total='Satisfaction score total', n='Respondents', scale='Survey scale max (5 for a 5-point scale)', w=0.5),
   dict(k='ratio', label='Complaint resolution', num='Complaints resolved on time', den='Total complaints', w=0.5)]),
 'LIV-08': ('T4', [dict(k='scores', label='Well-being sub-scores', items=[('Health/comfort', 'Health·comfort score', 0.30), ('Satisfaction', 'Satisfaction score', 0.30), ('Safety', 'Sense-of-safety score', 0.20), ('Convenience', 'Convenience score', 0.20)], w=1.0)]),
 'LIV-09': ('T4', [
   dict(k='survey', label='Perceived productivity', total='Perceived productivity survey total', n='Respondents', scale='Survey scale max (5 for a 5-point scale)', w=0.5),
   dict(k='gain', label='Productivity gain', a='Baseline-period productivity index', b='Eval-period productivity index', target='Target productivity gain rate', w=0.5)]),
 'LIV-10': ('T4', [
   dict(k='ratio', label='Circadian lighting compliance', num='Standard-met occupied hours', den='Total occupied hours', w=0.5),
   dict(k='survey', label='Lighting satisfaction', total='Lighting survey total', n='Respondents', scale='Survey scale max (5 for a 5-point scale)', w=0.5)]),
 'LIV-11': ('T1', [dict(k='ratio', label='Noise compliance', num='≤allowed-noise measurements', den='Total measurements', w=1.0)]),
 'LIV-12': ('T1', [dict(k='ratio', label='Thermal comfort compliance', num='PMV-in-range hours', den='Total occupied hours', w=1.0)]),
 'SAF-01': ('T3', [
   dict(k='ratio', label='Detection rate', num='Detected fire·drill events', den='Total fire·drill events', w=0.5),
   dict(k='time', label='Avg response time', total='Response time total', count='Event count', target='Target response time', w=0.5)]),
 'SAF-02': ('T3', [
   dict(k='ratio', label='Response success', num='Completed within target time', den='Total emergency events', w=0.5),
   dict(k='time', label='Avg response time', total='Response completion time total', count='Event count', target='Target response time', w=0.5)]),
 'SAF-03': ('T1', [
   dict(k='ratio', label='R1 Auth success', num='Normal auth success', den='Total auth attempts', w=0.5),
   dict(k='ratio', label='R2 Unauthorized blocked', num='Unauthorized access blocked', den='Unauthorized access attempts', w=0.5)]),
 'SAF-04': ('T3', [
   dict(k='ratio', label='Coverage rate', num='CCTV-coverable area', den='Target coverage area', w=0.5),
   dict(k='avail', label='CCTV uptime', total='Total operation hours', down='Downtime hours', w=0.5)]),
 'SAF-05': ('T1', [dict(k='accuracy', label='Count accuracy', est='Sensor count (occupancy)', actual='Actual value', w=1.0)]),
 'SAF-06': ('T3', [
   dict(k='ratio', label='Call resolution', num='Resolved calls', den='Total emergency calls', w=0.5),
   dict(k='time', label='Avg handling time', total='Handling time total', count='Call count', target='Target handling time', w=0.5)]),
 'SAF-07': ('T3', [dict(k='time', label='Avg incident response', total='Response time total', count='Incident count', target='Target response time', w=1.0)]),
 'SAF-08': ('T4', [dict(k='risk', label='Risk matrix', likelihood='Likelihood score', impact='Impact score', w=1.0)]),
 'SAF-09': ('T1', [dict(k='ratio', label='Security detection rate', num='Detected security events', den='Total security events', w=1.0)]),
 'SAF-10': ('T3', [
   dict(k='avail', label='Life-safety availability', total='Life-safety systems total operation hours', down='Life-safety systems outage hours', w=0.40),
   dict(k='value_target', label='Emergency power autonomy', actual='Emergency power autonomy', target='Target emergency power autonomy', dir='hi', w=0.30),
   dict(k='ratio', label='Drill rate', num='Disaster/evacuation drills conducted', den='Disaster/evacuation drills planned', w=0.30)]),
 'SAF-11': ('T1', [
   dict(k='ratio', label='R1 RTO achievement', num='Recovered within RTO', den='Total failures', w=0.5),
   dict(k='ratio', label='R2 RPO achievement', num='Data recovered within RPO', den='Total data recoveries', w=0.5)]),
 'SAF-12': ('T1', [dict(k='confusion', label='Prediction quality', tp='True Positive', tn='True Negative', fp='False Positive', fn='False Negative', w=1.0)]),
 'MOB-01': ('T1', [dict(k='ratio', label='Guidance accuracy', num='Correct guidance', den='Total guidance', w=1.0)]),
 'MOB-02': ('T2', [dict(k='value_target', label='EV-capable ratio', actual='[calc] EV-capable ratio', target='Target EV ratio', dir='hi', w=1.0)]),
 'MOB-03': ('T3', [
   dict(k='time', label='Avg wait time', total='Wait time total', count='Call count', target='Target wait time', w=0.5),
   dict(k='value_target', label='Transport efficiency', actual='[calc] Transport efficiency', target='Target transport efficiency', dir='hi', w=0.5)]),
 'MOB-04': ('T3', [dict(k='avail', label='Escalator uptime', total='Total operation hours', down='Downtime hours', w=1.0)]),
 'MOB-05': ('T2', [
   dict(k='value_target', label='Congestion', actual='[calc] Congestion', target='Target congestion cap', dir='lo', w=0.5),
   dict(k='value_target', label='Travel speed', actual='[calc] Average travel speed', target='Target travel speed', dir='hi', w=0.5)]),
 'MOB-06': ('T1', [
   dict(k='ratio', label='R1 Accessibility facilities', num='Accessibility facilities met', den='Required accessibility facilities', w=0.5),
   dict(k='ratio', label='R2 Support usage', num='Target persons who used mobility support at least once', den='Mobility-support target persons', w=0.5)]),
 'MOB-07': ('T2', [dict(k='ratio_target', label='Sustainable mode share', num=['Public transport trips', 'Walking/cycling trips (incl. shared bikes, PM)'], den='Total trips', target='Target sustainable mode share', dir='hi', w=1.0)]),
 'MOB-08': ('T2', [
   dict(k='value_target', label='Stops within walking range', actual='Stops within walking range', target='Target stop count', dir='hi', w=0.5),
   dict(k='value_target', label='Average walk distance', actual='Average walk distance', target='Standard walk distance', dir='lo', w=0.5)]),
 'MOB-09': ('T2', [dict(k='value_target', label='Available units', actual='Available units', target='Target available units', dir='hi', w=1.0)]),
 'MOB-10': ('T1', [dict(k='ratio', label='MaaS link rate', num='Linked transport modes', den='Transport modes available at the building (target 100% linked)', w=1.0)]),
 'MOB-11': ('T2', [dict(k='value_target', label='Bicycle parking bays', actual='Bicycle parking bays', target='Standard bicycle parking bays', dir='hi', w=1.0)]),
 'MOB-12': ('T2', [dict(k='value_target', label='Transport carbon emissions', actual='[calc] Transport carbon emissions', target='Target transport emissions', dir='lo', w=1.0)]),
}
assert len(M) == 65

# Building settings of the example building (tool sheet "Settings").
SETTINGS = dict(gfa_m2=25000, occupants=1200, parking_bays=500)

# The tool shows calculated fields rounded to 2 decimals but scores from the unrounded value.  A system computes
# from the stored inputs and rounds only for display, so the dashboards do the same.  Listed here are the
# calculated fields where the 2-decimal value would change the score (v = value of an input field, s = SETTINGS).
EXACT_CALC = {
    ('ENE-07', '[calc] Emission intensity'):
        lambda v, s: (v('Electricity use') * v('Electricity emission factor') + v('Fuel use') * v('Fuel emission factor')) / 1000 / s['gfa_m2'],
    ('MOB-05', '[calc] Average travel speed'):
        lambda v, s: v('Travel distance') / v('Travel time'),
}
