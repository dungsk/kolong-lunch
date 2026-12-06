export const recommendationLines = [
  '점심 고민은 코롱이가 맡았어요.',
  '오늘은 여기까지 걸어 볼까요?',
  '배에서 꼬르륵. 얼른 나가요!',
  '한 곳 콕 찍었어요. 어때요?',
  '점심 먹고 오는 길엔 천천히 걸어요.',
  '후보 한 장 물고 왔어요. 짠!'
];

export const recommendationLine = index => recommendationLines[index % recommendationLines.length];
