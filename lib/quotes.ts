export const QUOTES: { text: string; by: string }[] = [
  { text: 'Đi một ngày đàng, học một sàng khôn.', by: 'Tục ngữ Việt Nam' },
  { text: 'Hành trình vạn dặm bắt đầu từ một bước chân.', by: 'Lão Tử' },
  { text: 'Nước chảy đá mòn.', by: 'Tục ngữ Việt Nam' },
  { text: 'Biết người là sáng suốt, biết mình mới là minh triết.', by: 'Lão Tử' },
  { text: 'Việc hôm nay chớ để ngày mai.', by: 'Tục ngữ Việt Nam' },
  { text: 'Người học không ngừng thì chẳng bao giờ già.', by: 'Khổng Tử' },
  { text: 'Không sợ chậm, chỉ sợ dừng.', by: 'Cổ ngữ phương Đông' },
  { text: 'Thắng người là có sức, thắng mình mới là mạnh.', by: 'Lão Tử' },
  { text: 'Có công mài sắt, có ngày nên kim.', by: 'Tục ngữ Việt Nam' },
  { text: 'Tâm tĩnh thì việc sáng.', by: 'Cổ ngữ phương Đông' },
  { text: 'Mưa dầm thấm lâu.', by: 'Tục ngữ Việt Nam' },
  { text: 'Gieo hạt hôm nay, hái quả ngày mai.', by: 'Cổ ngữ phương Đông' },
  { text: 'Học, học nữa, học mãi.', by: 'V. I. Lênin' },
  { text: 'Một cây làm chẳng nên non, ba cây chụm lại nên hòn núi cao.', by: 'Ca dao Việt Nam' },
  { text: 'Thấy việc nghĩa mà không làm là không có dũng.', by: 'Khổng Tử' },
  { text: 'Cẩn tắc vô áy náy.', by: 'Tục ngữ Việt Nam' },
  { text: 'Sức khỏe là vàng.', by: 'Tục ngữ Việt Nam' },
  { text: 'Tích tiểu thành đại.', by: 'Cổ ngữ phương Đông' },
  { text: 'Dòng nước mềm mại nhất lại xuyên thủng được đá cứng nhất.', by: 'Lão Tử' },
  { text: 'Muốn đi nhanh hãy đi một mình, muốn đi xa hãy đi cùng nhau.', by: 'Ngạn ngữ châu Phi' },
];

export function quoteOfTheDay(d = new Date()) {
  const start = new Date(d.getFullYear(), 0, 0).getTime();
  const day = Math.floor((d.getTime() - start) / 86_400_000);
  return QUOTES[day % QUOTES.length];
}
