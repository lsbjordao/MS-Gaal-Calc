import test from 'node:test';
import assert from 'node:assert/strict';
import {completeSquare} from '../src/completing-square.js';
import {parsePolynomial} from '../src/polynomial.js';
import {GaalError} from '../src/math.js';

test('completa o quadrado do enunciado e do exemplo com a diferente de 1',()=>{
 const r=completeSquare('x² − 6x');
 assert.equal(r.value,'(x - 3)² - 9');
 assert.ok(r.extra.steps.some(step=>step.includes('-3')));
 assert.ok(r.extra.steps.some(step=>step.includes('9')));
 assert.equal(completeSquare('2x^2 + 8x + 5').value,'2(x + 2)² - 3');
});

test('coeficiente quadrático negativo compensa corretamente a constante',()=>{
 assert.equal(completeSquare('-x^2+6x-2').value,'-(x - 3)² + 7');
 assert.equal(completeSquare('-2x^2+8x+5').value,'-2(x - 2)² + 13');
});

test('frações e raízes são preservadas exatamente',()=>{
 assert.equal(completeSquare('x^2+3x+1').value,'(x + 3/2)² - 5/4');
 assert.equal(completeSquare('x^2-sqrt(2)*x').value,'(x - √2/2)² - 1/2');
 assert.equal(completeSquare('x^2/2+2x+1').value,'(1/2)(x + 2)² - 1');
});

test('expressões com y, quadrados prontos e termos zero são simplificados',()=>{
 assert.equal(completeSquare('y^2+4y+7').value,'(y + 2)² + 3');
 assert.equal(completeSquare('(x-3)^2-9').value,'(x - 3)² - 9');
 assert.equal(completeSquare('x^2-6x+9').value,'(x - 3)²');
 assert.equal(completeSquare('x^2+4').value,'x² + 4');
 assert.equal(completeSquare('-x^2').value,'-x²');
});

test('expressão copiada preserva a identidade inclusive com coeficientes compostos',()=>{
 const coefficients=expression=>Object.fromEntries([...parsePolynomial(expression,['x','y'],2)].map(([key,value])=>[key,value.toExpression()]));
 for(const expression of ['x^2-6x','-2x^2+8x+5','y^2+3y+1','x^2-sqrt(2)*x','(1+sqrt(2))*x^2+2*(1+sqrt(2))*x','x^2+(1+sqrt(2))*x+1']){
  assert.deepEqual(coefficients(completeSquare(expression).exactInput),coefficients(expression),expression);
 }
});

test('entradas não quadráticas, equações e duas variáveis são rejeitadas',()=>{
 for(const expression of ['', 'x+1','5','x^2-x^2','x^3','1/x','sqrt(x)','x^2+y','x^2+y^2','xy','x^2=0','z^2','globalThis.alert(1)']){
  assert.throws(()=>completeSquare(expression),GaalError,expression);
 }
});
