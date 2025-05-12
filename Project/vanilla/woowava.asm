; Analyzed from Woowava-Analyze 0.1 | Converted from Woowava-to-nasm 0.1
; Ванильная библиотека функций Woowava 0.1

; Пишет в консоль один символ [a8]
base_print_char:
	mov ah, 0x0E
	int 0x10
	ret

; Пишет в консоль число
base_print_num:
	
	ret

; Превращает число в строку
int_to_string_result db 10
int_to_string:
	mov edi, int_to_string_result + 9
	mov byte [int_to_string_result], 0
	dec edi
	mov ecx, 10
	ret