// Positions are fractions along each mapped canal curve, metres across and metres high.
export const passages=[
 [
  [.093,-6,2.6,'Bakery','Take the slip','Eight tomorrow. Six cream roses. He’s crossed out “whenever you can” and written “Monday is fine.”'],
  [.52,6,2.6,'Ferry office','Take the slip','White lilies for the first crossing. The paper smells like the orange soap Dad kept under the till.'],
  [.95,-5,2.6,'Mina','Give her the orders','Mina pulls up the spare stool. Her side of the counter is covered in unopened envelopes.']
 ],
 [
  [.069,6,1,'Friends · 4','Board four','Tory waves us aboard. Four places taken, six left. We have to keep the next family together.'],
  [.47,-6,1,'Choir · 5','Ask the choir','They’re running through the last verse. They’ll have to take the second boat.'],
  [.64,6,1,'Neighbors · 4','Ask the neighbors','That would leave two empty places. The six cousins can’t split up. Try the next landing.'],
  [.88,-6,1,'Cousins · 6','Board six','The youngest cousin hands you a paper bag. Dad used to buy these rolls for the gulls.'],
  [.993,4,1,'Tory','Tie up the boat','Ten passengers. The other nine will follow on the second boat.']
 ],
 [
  [.12,5,5.8,'Page one','Catch page','“Dad sang when he worked.” A thumbprint in green ink covers the last word.'],
  [.48,-6,9.6,'Page two','Catch page','“Orders resume on Monday.” The paper is still warm from the printer.'],
  [.71,4,3.1,'Page three','Catch page','“I miss hearing him downstairs.” Sonia wrote it in the margin so she could fold it away.'],
  [.94,-5,2.6,'Iris','Bring her the pages','Iris smooths out the creases. She leaves the margin unfolded.']
 ],
 [
  [.12,-5,3,'Mina','Share the ribbon','“You take that end.” Mina’s been carrying a second pair of scissors all morning.'],
  [.32,6,5,'Tory','Share the weight','“I’ve got the heavy side.” The knot between your teeth goes slack.'],
  [.61,-6,3,'Iris','Share the words','Iris tries out the first line. She gets his name wrong, blushes and tries again.'],
  [.971,4,2.6,'Rialto','Lower the wreath','For a moment, all four of you are holding on to the same thing.']
 ]
]
export function valid(id,n,seen){
 if(seen.includes(n))return false
 if(id===1)return n===0||n===3&&seen.includes(0)||n===4&&seen.includes(3)
 return n<passages[id].length-1||seen.length===n
}
export function nearest(id,u,seen){
 return passages[id].map(([at],n)=>({n,d:Math.abs(at-u)})).filter(o=>valid(id,o.n,seen)).sort((a,b)=>a.d-b.d)[0]?.n
}
export function objective(id,seen){
 return [
  ['Find both order slips','Collect the other slip','Meet Mina at the shop'],
  ['Bring the four friends aboard','Fill six seats with one family','Moor beside Tory'],
  ['Catch the scattered speech','Recover the other pages','Catch the last page','Find Iris by the quay'],
  ['Ask a friend to help','Share the weight','Find the last friend','Carry the wreath to Rialto']
 ][id][seen.length]
}
