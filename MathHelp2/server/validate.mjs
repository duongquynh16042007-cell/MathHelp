import { badRequest } from './errors.mjs';

export function object(value, name = 'Dữ liệu gửi lên') {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw badRequest(`${name} không đúng định dạng.`);
  return value;
}
export function string(value, name, { min = 0, max }) {
  if (typeof value !== 'string') throw badRequest(`${name} phải là chuỗi ký tự.`);
  const length = [...value].length;
  if (length < min) throw badRequest(min === 1 ? `${name} không được để trống.` : `${name} cần ít nhất ${min} ký tự.`);
  if (length > max) throw badRequest(`${name} dài tối đa ${max} ký tự.`);
  return value;
}
export function integer(value, name, min, max) {
  if (!Number.isInteger(value) || value < min || value > max) throw badRequest(`${name} phải là số nguyên từ ${min} đến ${max}.`);
  return value;
}
export function boolean(value, name) {
  if (typeof value !== 'boolean') throw badRequest(`${name} phải là đúng hoặc sai.`);
  return value;
}
export function oneOf(value, name, options) {
  if (!options.includes(value)) throw badRequest(`${name} không hợp lệ.`);
  return value;
}
export function requestId(value) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{16,64}$/.test(value)) throw badRequest('Mã yêu cầu không hợp lệ.');
  return value;
}
export function array(value, name, max) {
  if (!Array.isArray(value)) throw badRequest(`${name} phải là danh sách.`);
  if (value.length > max) throw badRequest(`${name} có quá nhiều phần tử.`);
  return value;
}
