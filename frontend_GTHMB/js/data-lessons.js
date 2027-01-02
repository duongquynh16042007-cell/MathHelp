/* Học liệu diễn giải từ giaitichmotbien.pdf. Số trang theo thứ tự trong tệp. */
(function(global) {
  'use strict';
  const lessons = [], quizzes = [];
  const tools = {
    tangent: 'Tiếp tuyến và đạo hàm',
    integral: 'Tích phân và diện tích',
    series: 'Tổng riêng và chuỗi Taylor'
  };
  const escape = global.MathRender.escapeHTML;
  const eq = global.MathRender.eqBlockHTML;
  const paragraph = s => '<p>'+escape(s)+'</p>';
  function question([text, answer, distractors, hint, explanation], key) {
    const choices = distractors.slice();
    choices.splice(key % 4,0,answer);
    return {questionHTML:escape(text), hint, explanation,
      options:choices.map((text,i)=>({id:'abcd'[i],text,correct:i===key%4}))};
  }
  function practice(lessonId, title, q, exam) {
    const id = 'gt'+(quizzes.length+1);
    const item = question(q,(quizzes.length*3+lessonId+1)%4);
    quizzes.push({ id, lessonId, title, type:'mcq', ...item, solutionHTML:escape(item.explanation), exam });
  }
  function lesson(pages,title,shortTitle,tool,summary,topics,examples,warning,check,drills) {
    const id = lessons.length+1;
    const sections=topics.map(([name,goal,text,formula,detail],index)=>({
      id:'gt'+id+'-'+(index+1), title:(index+1)+'. '+name,
      html:paragraph(text)+eq(escape(formula))+paragraph(detail), formula
    }));
    const relatedTools = [{route:'#/tools/'+tool+'?preset='+id,label:tools[tool]}];
    lessons.push({
      id, code:'Bài '+id, title, shortTitle, pages, summary, isCore:[3,7,11,13].includes(id),
      keywords:topics.flatMap(s=>[s[0],s[3]]), objectives:topics.map(s=>s[1]), sections,
      examples:examples.map(([title,statement,...steps])=>({title,statementHTML:escape(statement),stepsHTML:steps.map(escape)})),
      cautions:[{title:warning[0],body:warning[1]}], mistakes:warning.slice(2), relatedTools,
      quickCheck:question(check,id*3+2)
    });
    drills.forEach(([label,...q])=>practice(id,label,q));
  }
  lesson('2–7','Hàm số một biến và giới hạn','Hàm số và giới hạn','tangent',
    'Từ đồ thị của hàm số, xét những giá trị mà f(x) tiến tới khi x tiến gần một điểm từ trái và từ phải.',[
    ['Hàm số và đồ thị','Phân biệt tập xác định với tập giá trị.','Một hàm số trên D gán cho mỗi x thuộc D đúng một giá trị thực y. Tập giá trị gồm tất cả các đầu ra thực sự nhận được.','f : D → ℝ,  x ↦ f(x)     •     G = {(x, f(x)) | x ∈ D}','Khi chiếu đồ thị lên trục hoành ta đọc được D. Đường thẳng đứng qua một hoành độ chỉ được cắt đồ thị tại nhiều nhất một điểm.'],
    ['Giới hạn tại một điểm','Diễn giải giới hạn hữu hạn và tính bằng quy tắc đại số.','Ta muốn f(x) cách L ít hơn một sai số ε tùy ý bằng cách lấy x đủ gần a. Bản thân x = a không tham gia vào phép thử.','Với mọi ε > 0, tồn tại δ > 0 để 0 < |x − a| < δ ⇒ |f(x) − L| < ε.','Giới hạn của tổng và tích là tổng và tích các giới hạn hữu hạn. Với thương, giới hạn mẫu phải khác 0. Đối với đa thức, có thể thay x bằng a.'],
    ['Hai giới hạn một phía','Kiểm tra sự tồn tại của giới hạn tại điểm ghép.','Dùng nhánh x < a để tìm giới hạn trái và nhánh x > a để tìm giới hạn phải.','lim(x→a) f(x) = L ⇔ lim(x→a⁻) f(x) = lim(x→a⁺) f(x) = L','Nếu hai phía khác nhau thì việc gán lại f(a) không thể làm giới hạn hai phía tồn tại.']
  ],[
    ['Một điểm khuyết','Tìm giới hạn của (x − 1)/(x² − 1) khi x → 1.','Với x ≠ 1 gần 1, phân tích x² − 1 = (x − 1)(x + 1).','Rút gọn còn 1/(x + 1). Khi x → 1, thương tiến tới 1/2 dù hàm ban đầu không xác định tại 1.'],
    ['Ghép ba nhánh','Xét √(−x) khi x < 0, 3 − x khi 0 ≤ x < 3 và (x − 3)² khi x > 3. Tìm giới hạn tại 0 và 3.','Tại 0, giới hạn trái là 0 và giới hạn phải là 3. Không có giới hạn hai phía.','Tại 3, cả hai phía đều tiến về 0. Giới hạn bằng 0.']
  ],['Giá trị ở tâm','Có thể bỏ một điểm khỏi đồ thị mà vẫn giữ nguyên giới hạn tại điểm đó.','Đừng thay trực tiếp khi mẫu bằng 0.','Kiểm tra cả hai nhánh ở điểm nối.'],
  ['Khi x → 2, x² − x + 2 tiến tới đâu?','4',['2','0','6'],'Hàm đang xét là đa thức.','Thay 2 vào biểu thức được 4 − 2 + 2 = 4.'],[
    ['Đọc đồ thị','Một đường thẳng x = a cắt một đường cong ở hai điểm phân biệt. Đường cong có là đồ thị y = f(x) không?','Không',['Có','Chỉ khi a > 0','Chỉ khi a = 0'],'Xét số đầu ra ứng với a.','Hai tung độ khác nhau ứng với cùng một đầu vào.'],
    ['Giới hạn trái và phải','Giới hạn trái bằng 0, phải bằng 3. Giới hạn hai phía bằng bao nhiêu?','Không tồn tại',['0','3','3/2'],'Đối chiếu hai phía.','Hai giá trị không bằng nhau.']
  ]);

  lesson('8–15','Giới hạn dạng vô định và tính liên tục','Vô định và liên tục','tangent',
    'Khử dạng vô định, dùng vô cùng bé tương đương, kiểm tra liên tục và chứng minh sự tồn tại nghiệm.',[
    ['Khử dạng vô định','Chọn cách biến đổi cho các dạng 0/0 và ∞/∞.','Khi thay số cho 0/0, hãy phân tích tử và mẫu hoặc nhân liên hợp. Với phân thức khi x tiến ra vô cực, chia cho lũy thừa trội.','√u − √v = (u − v)/(√u + √v)','Đẳng thức dùng khi các căn xác định và tổng hai căn khác 0. Với hiệu lũy thừa, tách nhân tử chung trước khi lấy giới hạn.'],
    ['Vô cùng bé tương đương','Dùng giới hạn cơ bản trong tích và thương.','Hai vô cùng bé tương đương nếu tỉ số của chúng tiến tới 1. Các hệ thức sau đều xét khi x → 0.','sin x ∼ x,   1 − cos x ∼ x²/2,   ln(1 + x) ∼ x,   eˣ − 1 ∼ x','Có thể thay các nhân tử tương đương trong tích hoặc thương. Với hiệu của hai đại lượng cùng bậc, hãy biến đổi trước để tránh mất phần còn lại.'],
    ['Tính liên tục và giá trị trung gian','Kiểm tra liên tục và tìm khoảng chứa nghiệm.','Muốn liên tục tại a, f(a) phải xác định, giới hạn phải tồn tại và bằng f(a). Tại đầu mút khoảng đóng, xét từ phía trong.','lim(x→a) f(x) = f(a)','Hàm liên tục trên [a,b] nhận mọi giá trị giữa f(a) và f(b), đồng thời đạt giá trị lớn nhất và nhỏ nhất. Nếu f(a)f(b) < 0 thì có một nghiệm trong (a,b).']
  ],[
    ['Nhân liên hợp','Tính lim(x→0) (√(1 − x) − 1)/x.','Nhân cả tử và mẫu với √(1 − x) + 1. Tử mới bằng −x.','Rút gọn x khác 0 rồi lấy giới hạn của −1/(√(1 − x) + 1), được −1/2.'],
    ['Phát hiện nghiệm','Chứng minh x³ − x − 1 = 0 có nghiệm trong (0,3).','Đa thức f(x) = x³ − x − 1 liên tục trên [1,2].','f(1) = −1, f(2) = 5. Do đổi dấu, tồn tại c ∈ (1,2) ⊂ (0,3) sao cho f(c) = 0.']
  ],['Phân biệt tồn tại và duy nhất','Điều kiện đổi dấu bảo đảm ít nhất một nghiệm trong khoảng.','Không coi 0/0 là kết quả.','Không thay hai số hạng tương đương riêng rẽ trong một hiệu triệt tiêu.'],
  ['Cần chọn f(2) bằng bao nhiêu để nối liên tục (x² − x − 2)/(x − 2) tại 2?','3',['0','1','2'],'Tách tử thành hai nhân tử.','Tử bằng (x − 2)(x + 1). Giới hạn là 2 + 1.'],[
    ['Vô cùng bé','Tìm lim(x→0) (1 − cos x)/x².','1/2',['1','0','2'],'Dùng vô cùng bé bậc hai.','1 − cos x tương đương x²/2.'],
    ['Hiệu lũy thừa','Với m,n là số nguyên dương, tìm lim(x→1) (xⁿ − 1)/(xᵐ − 1).','n/m',['m/n','0','1/(m+n)'],'Rút nhân tử x − 1.','Hai tổng còn lại lần lượt có n và m số hạng tiến tới 1.']
  ]);

  lesson('16–23','Đạo hàm của hàm một biến','Đạo hàm và tiếp tuyến','tangent',
    'Từ hệ số góc cát tuyến đến đạo hàm, quy tắc dây chuyền và đạo hàm hàm ẩn.',[
    ['Cát tuyến và tiếp tuyến','Tìm hệ số góc tiếp tuyến bằng giới hạn.','Giữ P(a,f(a)) cố định, chọn Q(a + h,f(a + h)). Khi h ≠ 0, độ dốc PQ là tỉ số giữa thay đổi tung độ và hoành độ.','f′(a) = lim(h→0) [f(a + h) − f(a)]/h','Khi giới hạn hữu hạn tồn tại, tiếp tuyến có phương trình y − f(a) = f′(a)(x − a). Đây cũng là tốc độ biến thiên tức thời.'],
    ['Khả vi và các phép toán','Phối hợp các quy tắc tổng, tích và thương.','Khả vi tại một điểm kéo theo liên tục tại điểm đó. Chiều ngược lại có thể sai nếu đạo hàm trái và phải khác nhau.','(uv)′ = u′v + uv′,    (u/v)′ = (u′v − uv′)/v²','Đạo hàm tổng bằng tổng các đạo hàm. Với thương phải có v ≠ 0. Hằng số có đạo hàm 0.'],
    ['Hàm hợp và hàm ẩn','Tính đạo hàm khi biến phụ thuộc xuất hiện nhiều lần.','Nếu y = f(u) và u = g(x), đạo hàm lớp ngoài được tính tại g(x) rồi nhân đạo hàm lớp trong.','dy/dx = (dy/du)(du/dx)','Với phương trình chứa cả x và y, coi y là hàm theo x, lấy đạo hàm hai vế rồi gom các số hạng chứa y′.']
  ],[
    ['Định nghĩa đạo hàm','Tìm f′(a) với f(x) = 2x² − 3x.','Khai triển f(a + h) − f(a) = h(4a + 2h − 3).','Chia cho h rồi cho h → 0. Kết quả f′(a) = 4a − 3.'],
    ['Hàm hợp có số mũ lớn','Tính đạo hàm y = (x³ + 2)¹⁰⁰.','Đặt u = x³ + 2. Khi đó dy/du = 100u⁹⁹ và du/dx = 3x².','Nhân hai kết quả, được y′ = 300x²(x³ + 2)⁹⁹.']
  ],['Kiểm tra bằng cách giải tường minh','Với xy = 1, có thể đối chiếu y′ = −y/x với đạo hàm của 1/x.','Nhớ nhân đạo hàm hàm trong.','Khi lấy đạo hàm xy, phải có cả y và xy′.'],
  ['Với xy = 1, y′ bằng gì?','−y/x',['y/x','−x/y','1/x'],'Đạo hàm vế phải bằng 0.','y + xy′ = 0 nên y′ = −y/x.'],[
    ['Độ dốc tức thời','Tiếp tuyến của y = x² tại hoành độ a có độ dốc nào?','2a',['a²','a','2'],'Khai triển (a + h)².','Thương sai phân bằng 2a + h.'],
    ['Quy tắc dây chuyền','Đạo hàm của (3x⁴ + 1)⁷ là gì?','84x³(3x⁴ + 1)⁶',['7(3x⁴ + 1)⁶','12x³','84x⁴(3x⁴ + 1)⁶'],'Tính đạo hàm lớp trong trước.','Nhân 7(3x⁴ + 1)⁶ với 12x³.']
  ]);
  lesson('24–31','Hàm ngược, vi phân và đạo hàm cấp cao','Hàm ngược và vi phân','tangent',
    'Đảo quan hệ giữa đầu vào và đầu ra, tính vi phân để xấp xỉ và lấy đạo hàm nhiều lần.',[
    ['Đạo hàm của hàm ngược','Xác định điều kiện tồn tại và tính đạo hàm hàm ngược.','Hàm một–một không nhận cùng một giá trị tại hai đầu vào khác nhau. Hàm ngược đổi vai trò của x và y. Với hàm đơn điệu liên tục trên một khoảng, nếu f′(x) tồn tại và khác 0 thì','(f⁻¹)′(y) = 1/f′(x),    y = f(x)','Để đảo hàm sin, giới hạn x trong [−π/2,π/2]. Khi đó (arcsin x)′ = 1/√(1 − x²) trên (−1,1). Với hàm arctan, đạo hàm là 1/(1 + x²).'],
    ['Vi phân và xấp xỉ','Phân biệt số gia thực với phần tuyến tính của số gia.','Khi x thay đổi một lượng dx, vi phân là tích của đạo hàm với dx. Với dx nhỏ, dùng tiếp tuyến để thay đổi giá trị hàm gần điểm đã biết.','dy = f′(x)dx,    f(x + dx) ≈ f(x) + dy','Vi phân có thể tính theo quy tắc tổng, tích và thương như đạo hàm. Dấu xấp xỉ nhắc rằng số gia của hàm thường khác vi phân.'],
    ['Đạo hàm cấp cao','Tính đạo hàm cấp n của một tích bằng quy tắc Leibniz.','Lấy đạo hàm của f′ cho f″. Tiếp tục n lần thu được đạo hàm cấp n. Với tích uv, chia n lần đạo hàm cho hai thừa số.','(uv)⁽ⁿ⁾ = ∑ từ k = 0 đến n của C(n,k) u⁽ᵏ⁾v⁽ⁿ⁻ᵏ⁾','Đạo hàm cấp 0 là chính hàm ban đầu. Nếu u là đa thức bậc hai thì chỉ k = 0, 1, 2 có thể đóng góp. Với x độc lập, dⁿy = y⁽ⁿ⁾(dx)ⁿ.']
  ],[
    ['Hàm căn và hàm bình phương','Kiểm tra công thức hàm ngược cho y = √x, x > 0.','Giải ngược được x = y² với y > 0, nên dx/dy = 2y.','Vì dy/dx = 1/(2√x), nghịch đảo của đạo hàm này đúng bằng 2y.'],
    ['Đạo hàm cấp ba','Tính y‴ của y = exp(−x²).','Lấy đạo hàm hàm hợp được y′ = −2x exp(−x²).','Dùng quy tắc tích, y″ = (4x² − 2) exp(−x²).','Lấy thêm một đạo hàm được y‴ = (12x − 8x³) exp(−x²).']
  ],['Miền của hàm ngược','Đạo hàm của hàm ngược được lấy tại y = f(x), không nhất thiết tại x.','Phân biệt f⁻¹ với 1/f.','Không thay dấu xấp xỉ bằng dấu bằng khi bỏ phần dư.'],
  ['Giá trị chính của arcsin(1/2) là gì?','π/6',['5π/6','π/3','−π/6'],'Chọn góc trong [−π/2,π/2].','sin(π/6) = 1/2 và π/6 nằm trong khoảng quy định.'],[
    ['Vi phân đa thức','Tính dy với y = x⁴ + 3x² + 7.','(4x³ + 6x)dx',['4x³ + 6x','(4x³ + 3x)dx','(x³ + x)dx'],'Tính y′ rồi nhân dx.','Hằng số 7 có đạo hàm 0.'],
    ['Đạo hàm lượng giác ngược','Đạo hàm của arctan x là gì?','1/(1 + x²)',['1/(1 − x²)','1/√(1 − x²)','−1/(1 + x²)'],'Đặt x = tan y.','dx/dy = 1 + tan²y nên dy/dx = 1/(1 + x²).']
  ]);

  lesson('32–38','Ứng dụng của đạo hàm','Cực trị và L’Hospital','tangent',
    'Dùng đạo hàm để tối ưu, liên hệ độ dốc trung bình với tiếp tuyến và xử lý giới hạn vô định.',[
    ['Tối ưu trên một miền','Lập hàm mục tiêu và so sánh các giá trị ứng viên.','Trên đoạn đóng, hàm liên tục đạt giá trị lớn nhất và nhỏ nhất. Xét hai đầu mút, các điểm trong có đạo hàm bằng 0 và các điểm hàm xác định nhưng đạo hàm không tồn tại.','f′(c) = 0, f″(c) > 0 ⇒ cực tiểu tại c','Nếu f″(c) < 0 tại điểm dừng thì có cực đại. Với bài toán thực tế, loại nghiệm không thỏa điều kiện hình học.'],
    ['Rolle và giá trị trung bình','Kiểm tra giả thiết trước khi suy ra một tiếp tuyến song song với dây cung.','Nếu f liên tục trên [a,b], khả vi trên (a,b) và a < b thì tồn tại c nằm giữa a và b sao cho','f′(c) = [f(b) − f(a)]/(b − a)','Nếu f(a) = f(b) ta thu được định lý Rolle. Dấu của f′ cho biết chiều biến thiên. Nếu f′ bằng 0 trên cả khoảng thì f không đổi trên khoảng đó.'],
    ['Quy tắc L’Hospital','Nhận diện khi được phép lấy đạo hàm tử và mẫu.','Xét thương có dạng 0/0 hoặc ∞/∞. Hai hàm phải khả vi trên lân cận đang xét, trừ có thể tại điểm lấy giới hạn, với đạo hàm mẫu khác 0.','lim f(x)/g(x) = lim f′(x)/g′(x) nếu giới hạn của thương đạo hàm tồn tại, kể cả ±∞.','Đưa tích, hiệu hoặc lũy thừa vô định về dạng thương thích hợp. Khi cần lặp lại, kiểm tra lại dạng vô định sau mỗi lần.']
  ],[
    ['Rào vườn sát tường','Vườn chữ nhật 450 m² chỉ cần rào ba cạnh. Tìm chiều dài rào nhỏ nhất.','Gọi x là chiều dài mỗi cạnh vuông góc tường. Cạnh còn lại dài 450/x, x > 0.','L = 2x + 450/x. Giải L′ = 2 − 450/x² = 0 được x = 15.','L″ = 900/x³ > 0 trên miền xét. Vậy y = 30 và chiều dài nhỏ nhất là 60 m.'],
    ['Dạng 0/0','Tính lim(x→0) (1 − cos x)/x².','Sau lần thứ nhất thu được lim sin x/(2x), vẫn có dạng 0/0.','Lần thứ hai cho lim cos x/2 = 1/2.']
  ],['Điểm gấp khúc','Dù hai đầu mút có cùng độ cao, một góc nhọn bên trong có thể làm mất giả thiết khả vi của Rolle.','Không chỉ thử các điểm có f′ = 0.','L’Hospital dùng thương của hai đạo hàm, không dùng đạo hàm của thương.'],
  ['Nếu f(a) = f(b) và đủ giả thiết Rolle, có thể kết luận gì?','Có c ∈ (a,b) với f′(c) = 0',['f không đổi','f(a) = 0','f′(a) = f′(b)'],'Tính độ dốc dây cung.','Dây cung nằm ngang, vì vậy tồn tại một tiếp tuyến nằm ngang.'],[
    ['Giới hạn cơ bản','Tìm lim(x→0) sin x/x bằng L’Hospital.','1',['0','−1','∞'],'Lấy đạo hàm tử và mẫu.','cos x/1 tiến tới 1.'],
    ['Tối ưu hàng rào','Trong bài vườn 450 m², mỗi cạnh vuông góc tường dài bao nhiêu để tốn ít rào nhất?','15 m',['30 m','60 m','45 m'],'Dùng 2 − 450/x² = 0.','x² = 225. Chọn nghiệm dương.']
  ]);

  lesson('39–42','Nguyên hàm và tích phân bất định','Nguyên hàm','integral',
    'Nhận dạng họ nguyên hàm, chọn biến phụ hoặc tách tích để tìm một hàm có đạo hàm đã cho.',[
    ['Họ nguyên hàm','Kiểm tra nguyên hàm bằng đạo hàm.','Trên một khoảng, F là nguyên hàm của f khi F′ = f. Mọi nguyên hàm khác chỉ chênh một hằng số.','∫ f(x) dx = F(x) + C','Với n ≠ −1, nguyên hàm của xⁿ là xⁿ⁺¹/(n + 1) + C trên khoảng thích hợp. Riêng 1/x cho ln|x| + C trên từng khoảng không chứa 0.'],
    ['Đổi biến','Nhận ra đạo hàm của biểu thức bên trong.','Đặt u = g(x), viết du = g′(x)dx. Đổi đồng thời biểu thức và vi phân, tính theo u rồi thay lại biến x.','∫ f(g(x))g′(x) dx = F(g(x)) + C','Có thể cần đưa một hệ số hằng ra ngoài để khớp chính xác du.'],
    ['Từng phần','Chọn u và dv để tích phân còn lại đơn giản hơn.','Từ d(uv) = u dv + v du, chuyển một hạng tử sang vế kia và lấy nguyên hàm.','∫ u dv = uv − ∫ v du','Với đa thức nhân hàm mũ hoặc lượng giác, thường đặt đa thức là u để giảm bậc qua từng lần.']
  ],[
    ['Đổi biến dưới căn','Tính ∫ cos x / √(1 + sin x) dx khi 1 + sin x > 0.','Đặt u = 1 + sin x, du = cos x dx.','Tính ∫ du/√u = 2√u + C, rồi thay lại được 2√(1 + sin x) + C.'],
    ['Tích của x và cos x','Tính ∫ x cos x dx.','Đặt u = x và dv = cos x dx, nên du = dx và v = sin x.','Kết quả là x sin x − ∫ sin x dx = x sin x + cos x + C.']
  ],['Kiểm tra dấu','Lấy đạo hàm kết quả để kiểm tra cả hệ số lẫn dấu.','Không quên hằng số C.','Không bỏ vi phân khi đổi biến.'],
  ['Với ∫ x exp(−x²) dx và u = −x², x dx bằng gì?','−du/2',['du/2','−2du','du'],'Lấy vi phân của u.','du = −2x dx.'],[
    ['Nguyên hàm logarit','Tính ∫ ln x dx với x > 0.','x ln x − x + C',['1/x + C','x ln x + C','ln x + C'],'Chọn u = ln x, dv = dx.','Từng phần cho x ln x − ∫ dx.'],
    ['Đổi biến hàm mũ','Tính ∫ x exp(−x²) dx.','−exp(−x²)/2 + C',['exp(−x²)/2 + C','−exp(−x²) + C','exp(x²) + C'],'Đặt u = −x².','Tích phân bằng −1/2 lần nguyên hàm của eᵘ.']
  ]);

  lesson('43–53','Các dạng tích phân và tích phân xác định','Tích phân xác định','integral',
    'Từ phân thức hữu tỉ đến tổng diện tích các dải hẹp và định lý cơ bản của giải tích.',[
    ['Phân thức hữu tỉ','Phân tích phân thức thành các phân thức đơn giản.','Nếu bậc tử không nhỏ hơn bậc mẫu, chia đa thức trước. Phân tích mẫu và đặt hệ số cho từng nhân tử.','∫ A/(x − a) dx = A ln|x − a| + C','Với nhân tử tuyến tính lặp, cần các lũy thừa từ 1 đến bậc lặp. Với nhân tử bậc hai không có nghiệm thực, dùng tử bậc nhất rồi hoàn thành bình phương.'],
    ['Lượng giác và căn thức','Chọn phép đổi biến theo dạng của biểu thức.','Khi lũy thừa sin hoặc cos là số lẻ dương, tách một thừa số làm vi phân và đổi phần còn lại bằng sin²x + cos²x = 1.','cos²x = (1 + cos 2x)/2,    sin²x = (1 − cos 2x)/2','Khi cả hai số mũ chẵn, hạ bậc. Với căn chứa tam thức bậc hai, đưa về bình phương cộng hoặc trừ một hằng số trước khi chọn biến phụ.'],
    ['Tổng Riemann','Hiểu tích phân là giới hạn của tổng có dấu.','Chia [a,b] thành n đoạn đều, Δx = (b − a)/n. Chọn một điểm ξᵢ trong mỗi đoạn rồi cộng các tích chiều cao với chiều rộng.','∫ₐᵇ f(x) dx = lim(n→∞) ∑ᵢ f(ξᵢ)Δx','Phần dưới trục hoành đóng góp âm. Đổi thứ tự hai cận làm đổi dấu tích phân. Có thể cộng các tích phân trên hai đoạn kề nhau.'],
    ['Định lý cơ bản','Tính tích phân bằng hiệu giá trị của nguyên hàm.','Cho f liên tục trên [a,b] và F′ = f. Áp dụng công thức Newton–Leibniz.','∫ₐᵇ f(x) dx = F(b) − F(a)','Ngược lại, hàm tích lũy G(x) = ∫ₐˣ f(t) dt có G′(x) = f(x). Khi đổi biến trong tích phân xác định, đổi cả hai cận.']
  ],[
    ['Tách hai phân thức','Tìm nguyên hàm của (5x + 7)/[(x − 1)(x + 3)].','Tách thành A/(x − 1) + B/(x + 3). Đồng nhất hệ số cho A + B = 5 và 3A − B = 7.','A = 3, B = 2. Nguyên hàm là 3 ln|x − 1| + 2 ln|x + 3| + C.'],
    ['Dải dưới đường cong','Tính ∫ từ 0 đến b của x² dx với b > 0 bằng tổng phải.','Tại xᵢ = ib/n, mỗi dải có diện tích (ib/n)² b/n.','Dùng 1² + … + n² = n(n + 1)(2n + 1)/6. Tổng bằng b³(n + 1)(2n + 1)/(6n²).','Cho n → ∞ thu được b³/3, đúng với nguyên hàm x³/3.']
  ],['Cận và biến','Khi đặt u = g(x), cận mới lần lượt là g(a) và g(b).','Không tính diện tích hình học bằng tổng có dấu nếu đồ thị cắt trục.','Kiểm tra bậc đa thức trước khi tách phân thức.'],
  ['Nếu F′ = f liên tục trên [a,b], tích phân từ a đến b là gì?','F(b) − F(a)',['F(a) − F(b)','f(b) − f(a)','F(a) + F(b)'],'Thế cận trên trước.','Hằng số của nguyên hàm triệt tiêu trong hiệu.'],[
    ['Tổng diện tích','Với b > 0, tích phân của x từ 0 đến b là gì?','b²/2',['b²','b/2','b³/3'],'Đó là diện tích tam giác vuông.','Đáy và chiều cao đều là b.'],
    ['Cận biến thiên','Đạo hàm theo x của tích phân từ 1 đến x của dt/(1 + t²) là gì?','1/(1 + x²)',['arctan x','0','−2x/(1 + x²)²'],'Dùng định lý cơ bản.','Thế cận trên vào hàm dưới dấu tích phân.']
  ]);
  lesson('54–60','Tích phân suy rộng','Tích phân suy rộng','integral',
    'Thay cận vô hạn hoặc điểm kỳ dị bằng giới hạn thích hợp rồi xét hội tụ trước khi tính giá trị.',[
    ['Cận vô hạn','Chuyển tích phân trên nửa trục thành giới hạn.','Trước hết tích phân trên [a,A] hữu hạn. Sau đó cho A tăng vô hạn. Tích phân hội tụ khi giới hạn tồn tại và hữu hạn.','∫ₐ^∞ f(x) dx = lim(A→∞) ∫ₐᴬ f(x) dx','Trên toàn trục, chọn một mốc c và xét hai nửa riêng rẽ. Cả hai phải hội tụ. Không cho hai phần vô hạn triệt tiêu lẫn nhau.'],
    ['Điểm kỳ dị','Phân biệt hai ngưỡng hội tụ của tích phân lũy thừa.','Nếu f không bị chặn gần b, thay cận b bằng b − ε rồi cho ε → 0⁺. Nếu điểm kỳ dị nằm bên trong, tách miền tại điểm đó.','∫₁^∞ dx/xᵖ hội tụ khi p > 1.  ∫₀¹ dx/xᵖ hội tụ khi p < 1.','Tại p = 1, nguyên hàm là ln x. Cả hai tích phân mẫu đều phân kỳ.'],
    ['Tiêu chuẩn so sánh','Chọn một hàm không âm đã biết tính hội tụ.','Nếu 0 ≤ f ≤ g gần điểm bất thường và tích phân của g hội tụ thì tích phân của f cũng hội tụ. Nếu tích phân của f phân kỳ thì tích phân của g phân kỳ.','lim f(x)/g(x) = L,  0 < L < ∞ ⇒ hai tích phân không âm cùng tính hội tụ.','Với hàm đổi dấu, hội tụ của tích phân trị tuyệt đối kéo theo hội tụ của tích phân ban đầu.']
  ],[
    ['Cận trên vô hạn','Tính tích phân của 1/(1 + x²) từ 0 đến +∞.','Thay +∞ bằng A. Hiệu nguyên hàm là arctan A − arctan 0.','Cho A → +∞, kết quả bằng π/2.'],
    ['So sánh ở vô cực','Xét tích phân từ 1 đến +∞ của 1/[x√(1 + x²)].','Chọn g(x) = 1/x². Tỉ số f/g = x/√(1 + x²) tiến về 1.','Tích phân của g hội tụ với p = 2 nên tích phân cần xét cũng hội tụ.']
  ],['Hai đầu độc lập','Trước khi dùng hiệu nguyên hàm, hãy đánh dấu mọi điểm làm tích phân suy rộng.','Không thế trực tiếp vô cực như số thực.','Không đảo nhầm điều kiện p ở 0 và ở +∞.'],
  ['Tích phân của 1/x từ 1 đến +∞ có tính chất nào?','Phân kỳ',['Bằng 0','Bằng 1','Bằng π/2'],'Tính đến cận A hữu hạn.','ln A tăng không bị chặn.'],[
    ['Điểm kỳ dị','Khi nào tích phân của (b − x)⁻ᵅ từ a đến b, a < b, hội tụ?','α < 1',['α ≥ 1','α > 1','α = 1'],'Đặt u = b − x.','Điểm cần xét là u = 0.'],
    ['Tích phân toàn trục','Tính tích phân của 1/(1 + x²) trên ℝ.','π',['π/2','0','Phân kỳ'],'Tách tại 0.','Hàm chẵn, mỗi nửa cho π/2.']
  ]);

  lesson('61–67','Phương trình tham số và tọa độ cực','Tham số và tọa độ cực','integral',
    'Theo dõi quỹ đạo bằng tham số, chuyển đổi tọa độ và vẽ đường cong theo góc cực.',[
    ['Biểu diễn bằng tham số','Nhận diện đường cong khi cả x và y phụ thuộc t.','Mỗi giá trị t xác định một điểm (x(t),y(t)). Khử t để nhận dạng quỹ đạo, sau đó xét miền của t để xác định phần đường được vẽ.','x = a cos t,  y = b sin t  ⇒  x²/a² + y²/b² = 1','Với a,b > 0, khi t chạy từ 0 đến 2π ta được một vòng elip, bắt đầu tại (a,0).'],
    ['Bán kính và góc','Đổi một điểm giữa hệ cực và hệ vuông góc.','Góc θ đo từ trục cực. Khi r âm, điểm được lấy theo hướng ngược lại với tia góc θ.','x = r cos θ,    y = r sin θ,    x² + y² = r²','Một điểm có nhiều cặp tọa độ cực. Thêm 2π vào góc, hoặc đổi dấu r đồng thời cộng π vào góc, không làm đổi điểm.'],
    ['Đường cong cực','Dùng các giá trị đặc biệt và đối xứng để dựng đồ thị.','Với r = f(θ), tìm các góc cho r = 0, theo dõi dấu của r và đánh dấu vị trí xa gốc nhất.','r = a sin(2θ),  a > 0','Khi θ chạy từ 0 đến π/2, r tăng từ 0 lên a rồi giảm về 0. Đây là một cánh của đường hoa bốn cánh.']
  ],[
    ['Đường tròn qua gốc','Đổi r = 2 cos θ về tọa độ vuông góc.','Nhân với r được r² = 2r cos θ, tức x² + y² = 2x.','Hoàn thành bình phương cho (x − 1)² + y² = 1. Tâm là (1,0), bán kính 1.'],
    ['Hai tọa độ cùng một điểm','So sánh (1,−π/2) và (−1,π/2) trong hệ cực.','Điểm thứ nhất có x = cos(−π/2) = 0 và y = −1.','Điểm thứ hai có x = −cos(π/2) = 0 và y = −sin(π/2) = −1. Hai điểm trùng nhau.']
  ],['Kiểm tra hướng','Dùng cả sin và cos để kiểm tra góc phần tư.','Không bỏ các góc làm r âm.','Phương trình đã khử tham số chưa cho biết chiều chuyển động.'],
  ['Với r = a sin(2θ), a > 0, góc nào cho r = a ở cánh thứ nhất?','π/4',['0','π/2','π'],'Tìm khi sin(2θ) = 1.','Trong [0,π/2], 2θ = π/2 cho bán kính lớn nhất.'],[
    ['Phương trình cực','Đường r = a với a > 0 là gì?','Đường tròn tâm O bán kính a',['Đường thẳng','Một tia','Một điểm'],'Bình phương bán kính.','x² + y² = a².'],
    ['Khử tham số','Với x = cos²(t/2), y = sin²(t/2), tổng x + y bằng bao nhiêu?','1',['0','2','t'],'Dùng đẳng thức lượng giác.','Tổng hai bình phương sin và cos của cùng góc bằng 1.']
  ]);

  lesson('68–73','Ứng dụng tích phân xác định','Diện tích, công và khối tâm','integral',
    'Xác định phần tử diện tích, công hoặc mômen rồi cộng các phần tử bằng tích phân.',[
    ['Miền giữa hai đồ thị','Chọn dải đứng hoặc dải ngang và tìm cận.','Với dải đứng, tìm giao điểm để xác định đoạn tích phân. Lấy chiều cao bằng tung độ đường trên trừ tung độ đường dưới.','S = ∫ₐᵇ |f(x) − g(x)| dx','Nếu hai đồ thị đổi vị trí, chia miền tại các giao điểm. Với dải ngang, dùng chiều dài bên phải trừ bên trái và tích phân theo y.'],
    ['Diện tích trong tọa độ cực','Tính diện tích miền quét bởi bán kính.','Chia miền thành các quạt nhỏ. Một quạt có bán kính r và góc dθ đóng góp phần tử diện tích r²dθ/2.','S = (1/2) ∫ từ α đến β của r² dθ','Chọn góc sao cho miền được quét đúng một lần. Với hai đường bao cùng tia, lấy hiệu bình phương bán kính ngoài và trong.'],
    ['Công, mômen và khối tâm','Lập tích phân cho lực biến thiên và tấm phẳng đồng chất.','Với lực dọc chuyển động, dW = F(x)dx. Với tấm phẳng, mômen đối với một trục là tổng khối lượng từng phần nhân khoảng cách có dấu tới trục.','W = ∫ₐᵇ F(x)dx,   x̄ = Mᵧ/m,   ȳ = Mₓ/m','Đối với tấm đồng chất, mật độ chung triệt tiêu khi chia mômen cho khối lượng. Trọng tâm hình chữ nhật nằm ở giao hai đường chéo.']
  ],[
    ['Parabol và đường thẳng','Tính diện tích miền giữa y = x² và y = 4.','Giải x² = 4 cho cận −2 và 2. Trên đoạn này 4 ≥ x².','S = ∫ từ −2 đến 2 của (4 − x²) dx = [4x − x³/3] từ −2 đến 2 = 32/3.'],
    ['Công kéo lò xo','Lò xo dài tự nhiên 16 in. Cần lực 8 lb để kéo dãn 2 in. Tính công khi kéo từ chiều dài tự nhiên đến 24 in.','Độ dãn cuối là 8 in. Từ F = kx suy ra k = 8/2 = 4.','W = ∫ từ 0 đến 8 của 4x dx = 128 in·lb.']
  ],['Đổi hướng dải','Với y = x² và y = 4, dải ngang dài 2√y, tích phân từ 0 đến 4 cũng cho 32/3.','Không lấy bình phương hiệu hai bán kính thay cho hiệu hai bình phương.','Biến x của lò xo là độ dãn, không phải chiều dài toàn phần.'],
  ['Hai đồ thị y = 3 − x² và y = x + 1 giao nhau ở các hoành độ nào?','−2 và 1',['−1 và 2','0 và 1','−2 và 2'],'Đặt hai tung độ bằng nhau.','x² + x − 2 = (x + 2)(x − 1) = 0.'],[
    ['Diện tích hai đường','Tính diện tích giữa y = 3 − x² và y = x + 1.','9/2',['3','32/3','0'],'Lấy tích phân của 2 − x − x² từ −2 đến 1.','Thế cận vào 2x − x²/2 − x³/3 được 9/2.'],
    ['Khối tâm','Tấm chữ nhật đồng chất có hai đỉnh đối diện (0,0) và (b,h). Khối tâm ở đâu?','(b/2,h/2)',['(b,h)','(h,b)','(0,0)'],'Dùng đối xứng.','Hai trục đối xứng cắt nhau tại trung điểm đường chéo.']
  ]);

  lesson('74–80','Thể tích, độ dài cung và diện tích mặt tròn xoay','Khối và mặt tròn xoay','integral',
    'Chọn lát cắt, vỏ trụ hoặc vi phân cung theo đại lượng hình học cần tính.',[
    ['Đĩa và vành khăn','Lập công thức thể tích bằng lát cắt vuông góc trục quay.','Quay miền dưới đường y = f(x) ≥ 0 quanh Ox tạo các đĩa mỏng có bán kính f(x). Nếu lát cắt rỗng ở giữa, trừ diện tích đĩa nhỏ.','dV = π(R² − r²) dx,   0 ≤ r ≤ R','R và r là khoảng cách tới trục quay. Đĩa đặc ứng với r = 0.'],
    ['Vỏ trụ','Chọn dải song song với trục quay.','Quay dải đứng ở x ≥ 0 quanh Oy tạo vỏ trụ có chu vi 2πx, chiều cao f(x) và bề dày dx.','V = ∫ₐᵇ 2πx f(x) dx','Với trục quay khác, thay x bằng khoảng cách đến trục và f(x) bằng chiều cao thực của dải.'],
    ['Độ dài và diện tích mặt','Tính vi phân cung trước khi tính diện tích mặt.','Trong hệ vuông góc, ds² = dx² + dy². Trong hệ cực, ds² = dr² + r²dθ². Cộng các phần tử ds cho độ dài cung.','ds = √(1 + (y′)²) dx,    dS = 2πρ ds','ρ là khoảng cách đến trục quay. Quay quanh Ox lấy ρ = |y|. Diện tích mặt dùng độ dài cung thay vì chiều dày lát cắt.']
  ],[
    ['Khối cầu','Quay nửa đường tròn y = √(a² − x²) quanh Ox với a > 0. Tìm thể tích.','Lát cắt có diện tích π(a² − x²) với −a ≤ x ≤ a.','Dùng đối xứng, V = 2π[a²x − x³/3] từ 0 đến a = 4πa³/3.'],
    ['Khối nón','Tính thể tích nón cao h, bán kính đáy r.','Đặt đỉnh ở gốc và trục dọc Ox. Đường sinh có y = rx/h trên [0,h].','V = π(r/h)² ∫ từ 0 đến h của x² dx = πr²h/3.']
  ],['Chọn trục quay','Dải vuông góc trục quay cho đĩa hoặc vành khăn. Dải song song trục quay cho vỏ trụ.','Phân biệt 2πρ ds với πρ² dx.','Bán kính là khoảng cách không âm.'],
  ['Diện tích mặt cầu bán kính a bằng bao nhiêu?','4πa²',['πa²','4πa³/3','2πa'],'Dùng 2πy ds trên nửa đường tròn trên.','Với y = √(a² − x²), y ds = a dx. Tích phân 2πa từ −a đến a cho 4πa².'],[
    ['Độ dài cung','Với y = 2x√x, x ≥ 0, ds bằng gì?','√(1 + 9x) dx',['√(1 + 4x) dx','3√x dx','(1 + 9x) dx'],'Tính đạo hàm 2x√x.','y′ = 3√x, nên (y′)² = 9x.'],
    ['Vành khăn','Lát cắt có bán kính ngoài R và trong r. Diện tích bằng gì?','π(R² − r²)',['π(R − r)²','2π(R − r)','π(R² + r²)'],'Trừ hai đĩa.','Diện tích còn lại bằng πR² − πr².']
  ]);
  lesson('81–86','Chuỗi số và sự hội tụ của chuỗi số dương','Chuỗi số dương','series',
    'Nghiên cứu dãy tổng riêng và lựa chọn các tiêu chuẩn xét hội tụ cho chuỗi có số hạng không âm.',[
    ['Tổng riêng và điều kiện cần','Phân biệt số hạng với tổng riêng.','Với chuỗi ∑aₙ, đặt Sₙ = a₁ + … + aₙ. Chuỗi hội tụ khi Sₙ tiến đến một số hữu hạn, gọi là tổng chuỗi.','Sₙ → S ⇒ aₙ = Sₙ − Sₙ₋₁ → 0','Chiều đảo sai. Chuỗi điều hòa ∑1/n phân kỳ dù 1/n → 0. Thêm hoặc bớt hữu hạn số hạng không làm đổi tính hội tụ.'],
    ['So sánh chuỗi dương','Dùng chuỗi hình học và chuỗi p làm chuẩn.','Với 0 ≤ aₙ ≤ bₙ từ một chỉ số trở đi, nếu ∑bₙ hội tụ thì ∑aₙ hội tụ. Nếu aₙ/bₙ tiến tới số dương hữu hạn thì hai chuỗi cùng tính hội tụ.','∑ từ n = 1 của 1/nᵖ hội tụ ⇔ p > 1','Chuỗi 1 + x + x² + … hội tụ với |x| < 1 và có tổng 1/(1 − x).'],
    ['Tỉ số và căn thức','Chọn tiêu chuẩn phù hợp với giai thừa hoặc lũy thừa.','Với aₙ > 0, xét giới hạn tỉ số hai số hạng liên tiếp hoặc giới hạn căn bậc n của aₙ.','L = lim aₙ₊₁/aₙ  hoặc  L = lim ⁿ√aₙ','Nếu L < 1 thì chuỗi hội tụ, nếu L > 1 thì phân kỳ. L = 1 chưa cho kết luận bằng các tiêu chuẩn này.']
  ],[
    ['Tổng rút gọn','Tính ∑ từ n = 1 đến ∞ của 1/[n(n + 1)].','Tách số hạng thành 1/n − 1/(n + 1).','Các hạng liền nhau triệt tiêu, Sₙ = 1 − 1/(n + 1) → 1.'],
    ['Chuỗi có giai thừa','Xét ∑ từ n = 0 của 3ⁿ/n!.','Tỉ số aₙ₊₁/aₙ = 3/(n + 1).','Giới hạn tỉ số là 0 < 1 nên chuỗi hội tụ.']
  ],['L = 1','Hai chuỗi ∑1/n và ∑1/n² có cùng giới hạn tỉ số bằng 1 nhưng khác tính hội tụ.','Không kết luận hội tụ chỉ vì aₙ → 0.','Đối chiếu chiều bất đẳng thức khi so sánh.'],
  ['Chuỗi nào hội tụ?','∑1/n²',['∑1/n','∑1/√n','∑1'],'Dùng ngưỡng của chuỗi p.','Chỉ p = 2 lớn hơn 1 trong các lựa chọn.'],[
    ['Chuỗi hình học','Tổng 1 + x + x² + … với |x| < 1 bằng gì?','1/(1 − x)',['1/(1 + x)','x/(1 − x)','1 − x'],'Nhân tổng riêng với 1 − x.','(1 − x)Sₙ = 1 − xⁿ với n số hạng.'],
    ['So sánh giới hạn','Xét ∑ sin(1/n) từ n = 1.','Phân kỳ',['Hội tụ tuyệt đối','Tổng bằng 1','Tổng bằng 0'],'So sánh với 1/n.','Tỉ số tiến đến 1, chuỗi điều hòa phân kỳ.']
  ]);

  lesson('87–100','Chuỗi đan dấu, chuỗi lũy thừa và chuỗi Taylor','Chuỗi lũy thừa và Taylor','series',
    'Từ tiêu chuẩn Leibniz đến miền hội tụ, khai triển một hàm quanh tâm và kiểm tra phần dư.',[
    ['Hội tụ tuyệt đối và chuỗi đan dấu','Phân biệt hội tụ tuyệt đối với bán hội tụ.','Nếu ∑|aₙ| hội tụ thì ∑aₙ hội tụ tuyệt đối. Nếu ∑aₙ hội tụ còn ∑|aₙ| phân kỳ thì ta có bán hội tụ.','aₙ ≥ 0 giảm dần về 0 ⇒ a₁ − a₂ + a₃ − … hội tụ.','Tiêu chuẩn Leibniz xét độ lớn các số hạng. Muốn phân loại tuyệt đối hay bán hội tụ phải xét thêm chuỗi trị tuyệt đối.'],
    ['Bán kính và miền hội tụ','Tìm bán kính và xét từng đầu mút.','Với ∑aₙ(x − c)ⁿ, chuỗi hội tụ tuyệt đối khi |x − c| < R và phân kỳ khi |x − c| > R.','R = lim |aₙ/aₙ₊₁| khi tỉ số xác định và giới hạn tồn tại.','Khi 0 < R < ∞, thế riêng x = c − R và x = c + R vào chuỗi. R = 0 chỉ cho tâm, R = ∞ cho mọi x thực.'],
    ['Taylor và Maclaurin','Dựng đa thức Taylor và kiểm tra phần dư.','Khai triển quanh a dùng các đạo hàm tại a. Trường hợp a = 0 được gọi là khai triển Maclaurin.','Pₙ(x) = ∑ từ k = 0 đến n của f⁽ᵏ⁾(a)(x − a)ᵏ/k!','Muốn đồng nhất hàm với tổng chuỗi, cần f(x) − Pₙ(x) tiến tới 0. Với eˣ ta được 1 + x + x²/2! + …, với sin x là x − x³/3! + x⁵/5! − …'],
    ['Biến đổi chuỗi','Khai triển bằng phép thế, đạo hàm và tích phân từng số hạng.','Trong khoảng hội tụ, có thể lấy đạo hàm hoặc nguyên hàm từng số hạng của chuỗi lũy thừa. Khi tích phân, tính cả hằng số.','ln(1 + x) = x − x²/2 + x³/3 − …  với |x| < 1','Từ chuỗi hình học có thể thế biến, nhân các chuỗi hoặc tích phân để khai triển hàm mới. Kiểm tra lại điều kiện trên biến và các đầu mút.']
  ],[
    ['Xét hai đầu mút','Tìm miền hội tụ của ∑ từ n = 1 của xⁿ/n².','Tỉ số hệ số n và n + 1 bằng (n + 1)²/n², suy ra R = 1.','Tại x = 1 có chuỗi p với p = 2. Tại x = −1 chuỗi vẫn hội tụ tuyệt đối. Miền là [−1,1].'],
    ['Khai triển quanh 1','Khai triển 6/(x + 5) theo lũy thừa x − 1.','Đưa về 1/[1 + (x − 1)/6]. Công bội là −(x − 1)/6.','Tổng là 1 − (x − 1)/6 + (x − 1)²/36 − …, hội tụ khi −5 < x < 7. Tại hai đầu, số hạng không tiến về 0.']
  ],['Kiểm tra phần dư','Có đạo hàm mọi cấp tại tâm chưa đủ để khẳng định chuỗi Taylor biểu diễn đúng hàm.','Không tự động thêm cả hai đầu mút vào miền hội tụ.','Phân biệt chỉ số lũy thừa với số lượng số hạng.'],
  ['Tâm của khai triển Maclaurin là bao nhiêu?','0',['1','−1','π'],'Đây là trường hợp riêng của Taylor.','Các hệ số được tính bằng đạo hàm tại 0 chia cho giai thừa.'],[
    ['Chuỗi đan dấu','Chuỗi 1 − 1/2 + 1/3 − 1/4 + … thuộc loại nào?','Bán hội tụ',['Hội tụ tuyệt đối','Phân kỳ','Chuỗi hình học'],'Xét riêng chuỗi trị tuyệt đối.','Leibniz cho hội tụ, còn chuỗi điều hòa phân kỳ.'],
    ['Khai triển sin','Trong Maclaurin của sin x, hệ số x³ là gì?','−1/6',['1/6','−1/2','0'],'Tính đạo hàm cấp ba tại 0.','sin‴(0) = −1 và 3! = 6.']
  ]);

  // Câu tự luận được chuyển thành trắc nghiệm. Đề 1–2 ở trang 101, đề 3–4 ở trang 102.
  practice(7,'Đề 1 · Câu 3',['Tính tích phân của x²/(1+x)⁴ từ 0 đến 1.','1/24',['1/8','1/3','1/12'],'Đặt t = x/(1+x).','Vì dt = dx/(1+x)², tích phân trở thành tích phân của t² từ 0 đến 1/2, bằng (1/2)³/3 = 1/24.'],1);
  practice(10,'Đề 2 · Câu 4',['Tính diện tích phần nằm trong r = 2sinθ và ngoài r = 2(1−sinθ).','4√3 − 4π/3',['2√3 − 2π/3','4π/3','4√3 + 4π/3'],'Hai đường gặp nhau tại θ = π/6 và 5π/6 trên cung cần xét.','Lấy nửa hiệu bình phương hai bán kính và tích phân từ π/6 đến 5π/6. Nguyên hàm là −4cosθ − 2θ nên diện tích bằng 4√3 − 4π/3.'],2);
  practice(13,'Đề 3 · Câu 5',['Chuỗi lũy thừa của 5/(7−x) quanh x = 1 có bán kính hội tụ bằng bao nhiêu?','6',['7','5','1/6'],'Tách 7−x = 6−(x−1).','Viết thành (5/6) nhân với tổng cấp số nhân có công bội (x−1)/6. Điều kiện |x−1| < 6 cho R = 6.'],3);
  practice(11,'Đề 4 · Câu 4',['Quay tam giác giới hạn bởi hai trục tọa độ và x/5 + y/8 = 1 quanh Oy. Dùng phương pháp vỏ trụ tính thể tích.','200π/3',['40π','200π','320π/3'],'Vỏ trụ có bán kính x, chiều cao 8(1−x/5) với 0 ≤ x ≤ 5.','Tích phân từ 0 đến 5 của 2πx · 8(1−x/5) bằng 16π(25/2 − 25/3) = 200π/3.'],4);
  global.MATHHELP_LESSONS=lessons;
  global.MATHHELP_QUIZZES=quizzes;
  global.CALC_TOOLS=tools;
})(window);
