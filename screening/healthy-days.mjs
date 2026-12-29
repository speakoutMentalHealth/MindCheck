// CDC HRQOL-4, Healthy Days Core Module. Public-domain English items.
// https://archive.cdc.gov/www_cdc_gov/hrqol/HRQOL14_measure.htm
// This is a descriptive population-health measure, not a clinical diagnosis.
export const healthyDaysItems=[
 'Would you say that in general your health is excellent, very good, good, fair, or poor?',
 'Now thinking about your physical health, which includes physical illness and injury, for how many days during the past 30 days was your physical health not good?',
 'Now thinking about your mental health, which includes stress, depression, and problems with emotions, for how many days during the past 30 days was your mental health not good?',
 'During the past 30 days, for about how many days did poor physical or mental health keep you from doing your usual activities, such as self-care, work, or recreation?'
]
export const healthRatings=['Excellent','Very good','Good','Fair','Poor']
const day=n=>Number.isInteger(n)&&n>=0&&n<=30
export function scoreHealthyDays(rating,physical,mental,activity){
 if(!Number.isInteger(rating)||rating<0||rating>=healthRatings.length||!day(physical)||!day(mental))throw Error('Complete the available items before calculating.')
 // CDC directs respondents with zero physically and mentally unhealthy days to skip item 4.
 if(physical===0&&mental===0)activity=0
 if(!day(activity))throw Error('Complete the activity item before calculating.')
 const unhealthyDays=Math.min(30,physical+mental)
 return {rating:healthRatings[rating],physical,mental,activity,unhealthyDays,healthyDays:30-unhealthyDays}
}
