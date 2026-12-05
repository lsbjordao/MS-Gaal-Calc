import test from 'node:test';
import assert from 'node:assert/strict';
import {linearSystemFromEquations,completeMatrices,solveVectorParameter,directedCombination} from '../src/parameters.js';
import {solveDetailed} from '../src/algebra.js';
test('extracts coefficient matrices from editable equations',()=>{
 const s=linearSystemFromEquations('2x + y = 3-x; sqrt(2)y-z=1\nx+z=0');
 assert.deepEqual(s.variables,['x','y','z']);assert.deepEqual(solveDetailed(s.a,s.b).classification,'unique');
 assert.equal(s.a,'3, 1, 0; 0, sqrt(2), -1; 1, 0, 1');assert.equal(s.b,'3, 1, 0');
 for(const s of ['x*y=2','x^2=1','sin(x)=0','1=1',''])assert.throws(()=>linearSystemFromEquations(s));
 assert.throws(()=>linearSystemFromEquations('sin(x)=0'),/não aceita funções/);
 // outras letras também são incógnitas: x, y, z primeiro, depois em ordem alfabética
 const q=linearSystemFromEquations('2a+b=14\n-a+3b=14');
 assert.deepEqual(q.variables,['a','b']);assert.deepEqual(solveDetailed(q.a,q.b).particular,[4,6]);
 assert.deepEqual(linearSystemFromEquations('x+a=1\nx-a=3').variables,['x','a']);
});
test('completes symmetric and triangular matrices before evaluating expressions',()=>{
 const r=completeMatrices('1,a,b;2,2,c;3,2,1','symmetric','2,1,2;d,1,1;e,f,1','upper','2*transpose(A+B)');
 assert.deepEqual(r.value,[[6,4,6],[6,6,4],[10,6,4]]);
 assert.deepEqual(r.extra.assignments,{a:'2',b:'3',c:'2',d:'0',e:'0',f:'0'});assert.ok(r.extra.steps.length>2);
 assert.throws(()=>completeMatrices('1,a;2,1','none','1,0;0,1','none','A+B'),/determin|livre|insuficiente/i);
 assert.throws(()=>completeMatrices('1,a;2,1','symmetric','1,a;3,1','symmetric','A+B'),/inconsisten|contradi/i);
 assert.throws(()=>completeMatrices('1,0;0,1','antisymmetric','1,0;0,1','none','A'),/inconsisten|contradi/i);
 assert.deepEqual(completeMatrices('a,2;-2,0','antisymmetric','','none','A').value,[[0,2],[-2,0]]);
});
test('solves orthogonality and coplanarity for exact parameter values',()=>{
 assert.deepEqual(solveVectorParameter('coplanar','2,-2,0','k,0,2','2,2,-1','', 'k').extra.exactRoots,['-8']);
 assert.deepEqual(solveVectorParameter('orthogonal','3,4,-5','5k+2,1,7-k','','','k').extra.exactRoots,['5/4']);
 assert.equal(solveVectorParameter('orthogonal','1,0','0,k','','','k').extra.classification,'all');
 assert.equal(solveVectorParameter('orthogonal','1,0','1,k','','','k').extra.classification,'none');
 assert.deepEqual(solveVectorParameter('orthogonal','k,1','k,-2','','','k').extra.exactRoots,['-sqrt(2)','sqrt(2)']);
 assert.throws(()=>solveVectorParameter('orthogonal','1/k,1','1,2','','','k'));
});
test('checks angle roots in the unsquared equation and excludes zero vectors',()=>{
 assert.deepEqual(solveVectorParameter('angle','p,p-4,0','2,0,-2','','45','p').extra.exactRoots,['4']);
 assert.equal(solveVectorParameter('angle','p,p-4,0','2,0,-2','','135','p').extra.classification,'none');
 assert.equal(solveVectorParameter('angle','k,0','0,1','','45','k').extra.classification,'none');
 assert.equal(solveVectorParameter('angle','0,0','0,1','','90','k').extra.classification,'none');
 assert.throws(()=>solveVectorParameter('angle','k,1','1,0','','181','k'));
});
test('finds a directed vector of given magnitude and its linear combination',()=>{
 const r=directedCombination('-1,0,2','1,1,1','4*sqrt(3)','positive','3','2');
 assert.deepEqual(r.value,[5,8,14]);assert.deepEqual(r.extra.directedVector,[4,4,4]);
 assert.deepEqual(directedCombination('-1,0,2','1,1,1','4*sqrt(3)','negative','3','2').value,[-11,-8,-2]);
 assert.throws(()=>directedCombination('1,2,3','0,0,0','2','positive','1','1'));
 assert.throws(()=>directedCombination('1,2,3','1,0,0','2','positive','1','1'));
});
test('supports scientific scalar constants without inventing unknowns',()=>{
 assert.deepEqual(linearSystemFromEquations('1e2*x+y=2E-1'),{a:'100, 1',b:'1/5',variables:['x','y']});
 assert.deepEqual(completeMatrices('1e2,0;0,2E-1','diagonal','','none','A').value,[[100,0],[0,0.2]]);
});
test('resolves diagonal and lower constraints and reports angle-domain exclusions',()=>{
 assert.deepEqual(completeMatrices('1,a;0,1','lower','2,0;b,3','diagonal','A+B').value,[[3,0],[0,4]]);
 const r=solveVectorParameter('angle','k,0','1,0','','0','k');
 assert.equal(r.extra.classification,'all');assert.ok(r.extra.conditions.some(c=>c.includes('> 0')));
 assert.equal(solveVectorParameter('angle','1,0','-1,0','','0','k').extra.classification,'none');
 assert.throws(()=>solveVectorParameter('orthogonal','k^2,1','k,0','','','k'),/grau 2/);
});

test('parâmetro pelo determinante: singularidade, valor-alvo e casos-limite',async()=>{
 const {solveDeterminantParameter:f}=await import('../src/parameters.js');
 assert.equal(f('k, 2; 3, 6','k','0').exactText,'k = 1');
 assert.equal(f('k, 1; 4, k','k','0').exactText,'k = -2 ou k = 2');
 assert.equal(f('k, 2; 3, 6','k','12').exactText,'k = 3');
 assert.equal(f('1, 2, 0; 0, k, 1; 2, 1, 3','k','0').exactText,'k = -1');
 assert.equal(f('1, 2, 3; 0, k, 1; 2, 4, 6','k','0').extra.classification,'all');
 assert.equal(f('k, 1; -1, k','k','0').extra.classification,'none');
 assert.throws(()=>f('k, 0, 0; 0, k, 0; 0, 0, k','k','0'),/grau 3/);
 assert.throws(()=>f('k, a; 3, 6','k','0'),/apenas o parâmetro/);
 assert.throws(()=>f('k, 2, 1; 3, 6, 1','k','0'),/quadrada/);
});

test('determinante a partir de outro: trocas, escalas, transposta e casos indeterminados',async()=>{
 const {relateDeterminants:f}=await import('../src/parameters.js');
 const r=f('a, b; c, d','5','c, d; 3a, 3b');
 assert.equal(r.exactText,'-15');assert.equal(r.extra.fatorDeProporcao,'-3');
 assert.ok(r.extra.steps.some(s=>/troca de linhas/.test(s)));assert.ok(r.extra.steps.some(s=>/2ª linha multiplicada por 3/.test(s)));
 assert.equal(f('a, b; c, d','4','2a, 2b; 2c, 2d').exactText,'16');
 assert.equal(f('a, b, c; d, e, f; g, h, i','3','2a, 2b, 2c; 2d, 2e, 2f; 2g, 2h, 2i').exactText,'24');
 assert.equal(f('a, b; c, d','5','a, c; b, d').exactText,'5');
 assert.equal(f('a, b; c, d','5','b, d; a, c').exactText,'-5');
 assert.equal(f('a, b; c, d','5','a+2c, b+2d; c, d').exactText,'5');
 assert.equal(f('a, b; c, d','1/2','c, d; a, b').exactText,'-1/2');
 assert.throws(()=>f('a, b; c, d','5','a+1, b; c, d'),/não é um múltiplo fixo/);
 assert.throws(()=>f('a, b; c, d','5','a, b, 1; c, d, 1; 1, 1, 1'),/mesma ordem/);
 assert.throws(()=>f('1, 2; 3, 4','5','1, 2; 3, 4'),/letras/);
});

test('discussão de sistema com parâmetro: SPD, SPI e SI conforme o valor',async()=>{
 const {discussParametricSystem:f}=await import('../src/parameters.js');
 const q=f('x+2y=3\n2x+ky=5','k');
 assert.equal(q.exactText,'k = 4: SI (impossível)\nk ≠ 4: SPD (solução única)');
 assert.equal(q.extra.impossivel,'k = 4');assert.equal(q.extra.infinitasSolucoes,'nenhum valor');
 assert.equal(f('x+2y=3\n2x+ky=6','k').extra.infinitasSolucoes,'k = 4');
 const rhs=f('x+2y=3\n2x+4y=k','k');assert.equal(rhs.extra.infinitasSolucoes,'k = 6');assert.equal(rhs.extra.impossivel,'k ≠ 6');
 const both=f('kx+y=1\nx+ky=1','k');assert.equal(both.extra.infinitasSolucoes,'k = 1');assert.equal(both.extra.impossivel,'k = -1');
 assert.equal(f('x+y+z=1\nx+2y+kz=2\nx+4y+k^2z=4','k').extra.infinitasSolucoes,'k = 1; k = 2');
 assert.equal(f('mx+2y=1\n3x+my=2','m').extra.impossivel,'m = -√6; m = √6');
 assert.equal(f('x+y=2\nx-y=0','k').extra.solucaoUnica,'qualquer k');
 assert.equal(f('x+y+z=k\nx-y=1','k').extra.infinitasSolucoes,'qualquer k');
 assert.throws(()=>f('x+2y=3','k'),/2 ou 3 equações/);
 assert.throws(()=>f('x*y+k=1\nx+y=2','k'),/não é linear/);
 assert.throws(()=>f('x+2w=3\n2x+ky=5','k'),/incógnitas/);
});

test('regra de Cramer: determinantes com coluna trocada e casos com D = 0',async()=>{
 const {cramerRule:f}=await import('../src/parameters.js');
 const r=f('4x+y=6\n2x+3y=8');
 assert.equal(r.exactText,'D = 10\nDx = 10  →  x = Dx / D = 10 / 10 = 1\nDy = 20  →  y = Dy / D = 20 / 10 = 2');
 assert.deepEqual(r.stages[2].matrix,[['4','6'],['2','8']]);
 assert.equal(r.extra.solucao,'(x, y) = (1, 2)');
 assert.equal(f('2x+y-z=1\nx-y+2z=5\n3x+2y+z=10').extra.solucao,'(x, y, z) = (1, 2, 3)');
 assert.equal(f('3x+4y=8\ny=2x-1').extra.solucao,'(x, y) = (12/11, 13/11)');
 assert.match(f('x+2y=3\n2x+4y=5').exactText,/não se aplica\nO sistema é SI/);
 assert.match(f('x+2y=3\n2x+4y=6').exactText,/SPI/);
 assert.throws(()=>f('x+y=1'),/sistema quadrado/);
});

test('parâmetro pelo módulo: ‖u‖ = ‖v‖ + c e ‖u‖ = c',async()=>{
 const {solveNormParameter}=await import('../src/parameters.js');
 const r=solveNormParameter('k,10,6','-5,0,12','2','k');
 assert.equal(r.exactText,'k = -√89 ou k = √89');
 assert.ok(r.extra.steps.includes('k² = 89.'));
 assert.equal(solveNormParameter('k,1','','5','k').exactText,'k = -2√6 ou k = 2√6');
 assert.equal(solveNormParameter('k,10,6','-5,0,12','-20','k').exactText,'Sem solução real');
 assert.throws(()=>solveNormParameter('1,2','k,1','1','k'),/componentes numéricas/);
});

test('parâmetro para a reta ser tangente à cônica',async()=>{
 const {solveTangentParameter}=await import('../src/parameters.js');
 const r=solveTangentParameter('8y^2+32y=2x+8','x-4y+k=0','k');
 assert.equal(r.exactText,'k = 13');
 assert.deepEqual(r.extra.pontosDeTangencia,['(-19, -3/2)']);
 assert.deepEqual(r.extra.steps.slice(0,4),[
  'Da reta: x = 4y − k.',
  'Substituindo na cônica: 8y² + 24y + 2k − 8 = 0, com a = 8, b = 24 e c = 2k − 8.',
  'Tangência: raiz dupla, ou seja, Δ = b² − 4ac = 0. Δ = 24² − 4·8·(2k − 8) = −64k + 832.',
  'Com k = 13: y = −b/(2a) = −3/2; ponto de tangência (−19, −3/2).'
 ]);
 assert.ok(r.scene.points.some(p=>p.name==='T'));
 assert.equal(solveTangentParameter('x^2+y^2=4','y=k','k').exactText,'k = -2 ou k = 2');
 assert.equal(solveTangentParameter('y=x^2','y=2x+k','k').exactText,'k = -1');
 assert.equal(solveTangentParameter('x^2+y^2=k','x+y=2','k').exactText,'k = 2');
 assert.equal(solveTangentParameter('y^2=4x','y=k','k').exactText,'Sem solução real');
 assert.throws(()=>solveTangentParameter('x+y=1','y=k','k'),/não é uma cônica/);
 assert.throws(()=>solveTangentParameter('x^2+y^2=1','y=x^2+k','k'),/1º grau/);
 assert.throws(()=>solveTangentParameter('x^2+y^2=1','y=x+k','x'),/diferente de x e y/);
});

test('reta tangente: a cena é desenhada no gráfico 2D', async()=>{
 const {solveTangentParameter}=await import('../src/parameters.js');
 const r=solveTangentParameter('8y^2+32y=2x+8','x-4y+k=0','k');
 assert.ok(r.scene);
 assert.equal(r.view,'2d');
});

// O app escolhe o gráfico 3D quando a operação não informa a vista e algum ponto
// não tem z = 0; o desenho 3D lê p.xyz e falhava com "v is not iterable".
test('cenas sem vista 2D têm coordenadas xyz em todos os pontos', async()=>{
 const {STUDY_MODES}=await import('../src/study.js');
 const {OPERATION_EXAMPLES}=await import('../src/examples.js');
 for(const [mode,config] of Object.entries(STUDY_MODES))for(const operation of config.operations){
  const raw=Object.fromEntries(Object.entries(config.fields).map(([key,field])=>[key,field.defaultValue]));
  Object.assign(raw,OPERATION_EXAMPLES[mode]?.[operation.id]??{});
  let out;try{out=operation.run(raw);}catch{continue;}
  if(!out?.scene||out.view==='2d')continue;
  for(const item of [...(out.scene.points??[]),...(out.scene.vectors??[])])
   assert.ok(Array.isArray(item.xyz),`${mode}/${operation.id}: ${item.name} sem xyz`);
 }
});

test('passo a passo escreve os polinômios como no papel', async()=>{
 const {solveVectorParameter:f,solveNormParameter:n,directedCombination:d}=await import('../src/parameters.js');
 const equation=r=>r.extra.steps.find(s=>/ = 0\.$/.test(s)&&!/:/.test(s));
 assert.equal(equation(f('orthogonal','k,1,0','2,1,0','','','k')),'2k + 1 = 0.');
 assert.equal(equation(f('orthogonal','k,1,0','-1,2,0','','','k')),'−k + 2 = 0.');
 assert.equal(equation(f('orthogonal','k,1,0','1+sqrt(2),-1,0','','','k')),'(1 + √2)k − 1 = 0.');
 assert.equal(equation(f('orthogonal','sqrt(3)*k,1,0','2,sqrt(3),0','','','k')),'2√3·k + √3 = 0.');
 assert.deepEqual(n('k,10,6','-5,0,12','2','k').extra.steps.slice(0,4),[
  '‖v‖ = √((−5)² + 0² + 12²) = √169 = 13.',
  'Condição: ‖u‖ = ‖v‖ + 2 = 15.',
  '‖u‖² = k² + 136.',
  'Elevando os dois lados ao quadrado: k² + 136 = 225, ou seja, k² − 89 = 0.'
 ]);
 assert.ok(n('k,0,0','3,4,0','-3','k').extra.steps.includes('Condição: ‖u‖ = ‖v‖ − 3 = 2.'));
 assert.equal(d('-1,0,2','1,1,1','4*sqrt(3)','positive','1/2','-3').extra.steps.at(-1).startsWith('w = (1/2)u − 3v = '),true);
 assert.equal(d('-1,0,2','1,1,1','4*sqrt(3)','positive','0','1').extra.steps.at(-1).startsWith('w = v = '),true);
});
