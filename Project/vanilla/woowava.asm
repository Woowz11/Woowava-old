; Converted from Woowava-to-nasm 0.0.0
; Ванильная библиотека функций Woowava 0.0.0

base_print_char:
	mov ah, 0x0E
	mov al, 'A'
	int 0x10
ret